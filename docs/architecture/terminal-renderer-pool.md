# Terminal model ownership and renderer pools

This guide elaborates on `TERAX.md`, which takes precedence.

Every terminal leaf owns one PTY and one xterm session record. xterm parser state
is persisted in a bounded renderer pool so switching tabs, toggling WebGL, or
losing a GPU context does not reset the PTY, cwd, selection, scrollback, or
search target.

## Presentation resources

`lib/rendererPool.ts` owns at most five xterm `Terminal` slots. A visible leaf
leases one slot and may attach the WebGL addon. The addon is loaded when the
renderer preference is `auto` or `webgl`; `dom` keeps xterm's built-in DOM
renderer for graphics compatibility.

Hidden tabs park their slot and release it after idle work completes. Dormant
PTY output is held in a bounded ring. Idle slots keep one warm instance, and the
rest are reaped after a grace period. Releasing a slot serializes its buffer so
the next lease can restore it without keeping an invisible canvas alive.

WebGL context loss detaches the addon and retries attachment. If WebGL remains
unavailable, xterm continues rendering through the DOM path with the same
parser and PTY session.

## Input and accessibility

The renderer pool handles clipboard, right-click paste, file drops, IME bridging,
cursor policy, and readline key remapping before bytes reach the PTY. xterm's
screen-reader mode is controlled by the terminal accessibility preference.

## Recovery

Renderer replacement never respawns the shell or discards PTY output. Focused,
background, and hidden leaves have separate lease policies. Alternate-screen and
foreground jobs stay live while hidden so full-screen applications can repaint
without losing state.
