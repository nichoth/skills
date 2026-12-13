# File sync design

Requirements:
- R1. Sync a folder of files between 2-5 devices owned by one user.
- R2. Work offline; changes made offline sync later.
- R3. Detect concurrent edits to the same file and keep both versions.
- R4. Deleted files stay deleted (no resurrection).
- R5. Detect corrupted transfers.
- R6. Large files should not be re-sent in full for small edits.

Design:
1. Every file has a version vector (device id -> counter).
2. A global Lamport clock is kept per device and stamped on every change.
3. Each file's SHA-256 content hash is stored.
4. The file's mtime is stored and compared on each scan.
5. A `dirty` flag is set on a file when the watcher sees a change.
6. A change journal table records every local edit with (path, lamport, hash).
7. A separate tombstone table records deletions with (path, lamport).
8. Each directory has a manifest file listing children and their hashes.
9. A sync-session lock prevents two sync runs at once.
10. A retry queue with exponential backoff re-sends failed transfers.
11. Delta transfer uses rsync-style rolling checksums over 4 KiB blocks.
12. After transfer, the receiver recomputes SHA-256 and compares.
13. Conflicts are detected when version vectors are concurrent, and the
    loser is saved as `name (conflict from <device>).ext`.
