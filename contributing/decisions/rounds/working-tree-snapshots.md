# Working-tree snapshots

After the first round, the host changes the reviewed files, and the reviewer has to check these changes.
Diffs under review can be huge, and the host may forget to mention some of its edits, or not know about edits that the user made.

Both commands of the skill record the state of the files before a round as a Git tree, and the reviewer compares the trees of two rounds.
The comparison shows which recorded files differ between the rounds, including edits that the host did not mention, but not files that Git ignores.

The alternatives:

- Reading the whole diff again in each round needs no snapshots.
  But on a huge diff the reviewer loses focus and spends tokens on material that it has already covered.
- Relying on the host's list of changes is the simplest, but can miss edits that the host forgot to mention or never saw.
- Comparing `git status` or diff statistics can miss edits: replacing one modified line with another can leave both unchanged.

For a review without the helper, the snapshots could also be Git commands in the instructions, without a command of their own.
This was tried for bb threads: the commands could run the Git hooks of the project and record a wrong state when copying the index failed, both of which the code of the helper already handles.
So the snapshot command shares that code.
