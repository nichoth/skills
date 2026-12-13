import { EventEmitter } from 'node:events'

export enum RequestState {
    Idle = 'idle',
    Pending = 'pending',
    Retrying = 'retrying',
    Success = 'success',
    Error = 'error',
    Cancelled = 'cancelled',
}

export class CancelToken {
    cancelled = false
    private listeners:Array<() => void> = []

    cancel ():void {
        if (this.cancelled) return
        this.cancelled = true
        for (const fn of this.listeners) fn()
    }

    onCancel (fn:() => void):void {
        this.listeners.push(fn)
    }
}

interface CacheEntry {
    value:unknown;
    expiresAt:number;
}

class RetryQueue {
    private timers = new Set<ReturnType<typeof setTimeout>>()

    schedule (attempt:number, fn:() => void):void {
        const delay = 2 ** attempt * 100
        const timer = setTimeout(() => {
            this.timers.delete(timer)
            fn()
        }, delay)
        this.timers.add(timer)
    }

    clear ():void {
        for (const t of this.timers) clearTimeout(t)
        this.timers.clear()
    }
}

export class Client extends EventEmitter {
    private cache = new Map<string, CacheEntry>()
    private lru:string[] = []
    private inflight = new Map<string, Promise<unknown>>()
    private states = new Map<string, RequestState>()
    private subscribers = new Map<string, Set<(loading:boolean) => void>>()
    private pendingCount = 0
    private retries = new RetryQueue()

    constructor (
        private baseUrl:string,
        private ttlMs = 30_000,
        private maxEntries = 100,
    ) {
        super()
    }

    get (path:string, token?:CancelToken):Promise<unknown> {
        const cached = this.cache.get(path)
        if (cached && cached.expiresAt > Date.now()) {
            this.touch(path)
            return Promise.resolve(cached.value)
        }

        const existing = this.inflight.get(path)
        if (existing) return existing

        const promise = new Promise<unknown>((resolve, reject) => {
            const attempt = (n:number) => {
                if (token?.cancelled) {
                    this.setState(path, RequestState.Cancelled)
                    return reject(new Error('cancelled'))
                }
                this.setState(path, n === 0 ?
                    RequestState.Pending :
                    RequestState.Retrying)

                const ctrl = new AbortController()
                token?.onCancel(() => ctrl.abort())

                fetch(this.baseUrl + path, { signal: ctrl.signal })
                    .then(async res => {
                        if (res.status >= 500) throw new Error('server')
                        const value:unknown = await res.json()
                        this.store(path, value)
                        this.setState(path, RequestState.Success)
                        resolve(value)
                    })
                    .catch(err => {
                        if (!token?.cancelled && n < 3) {
                            this.retries.schedule(n, () => attempt(n + 1))
                            return
                        }
                        this.setState(path, token?.cancelled ?
                            RequestState.Cancelled :
                            RequestState.Error)
                        reject(err)
                    })
            }
            attempt(0)
        })

        this.inflight.set(path, promise)
        const done = () => { this.inflight.delete(path) }
        promise.then(done, done)
        return promise
    }

    isLoading (path:string):boolean {
        const state = this.states.get(path)
        return state === RequestState.Pending ||
            state === RequestState.Retrying
    }

    onLoading (path:string, fn:(loading:boolean) => void):() => void {
        const set = this.subscribers.get(path) ?? new Set()
        set.add(fn)
        this.subscribers.set(path, set)
        return () => { set.delete(fn) }
    }

    get pending ():number {
        return this.pendingCount
    }

    private setState (path:string, next:RequestState):void {
        const wasLoading = this.isLoading(path)
        this.states.set(path, next)
        const loading = this.isLoading(path)
        if (loading === wasLoading) return

        this.pendingCount += loading ? 1 : -1
        this.emit(loading ? 'loading' : 'settled', path, next)
        for (const fn of this.subscribers.get(path) ?? []) fn(loading)
    }

    private store (path:string, value:unknown):void {
        this.cache.set(path, { value, expiresAt: Date.now() + this.ttlMs })
        this.touch(path)
        while (this.lru.length > this.maxEntries) {
            const oldest = this.lru.shift()
            if (oldest) this.cache.delete(oldest)
        }
    }

    private touch (path:string):void {
        this.lru = this.lru.filter(p => p !== path)
        this.lru.push(path)
    }
}
