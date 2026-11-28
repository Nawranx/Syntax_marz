/**
 * Runs the backend (port 4000) and the frontend (port 3000) together with Bun: `bun run dev` or
 * `bun run start` in this folder. Each line of output is prefixed with [backend] or [frontend];
 * Ctrl+C stops both.
 */
import { spawn } from "node:child_process"

const script = process.argv[2] === "start" ? "start" : "dev"
const apps = [
  { name: "backend", colour: "\x1b[35m" },
  { name: "frontend", colour: "\x1b[36m" },
]

const children = apps.map(({ name, colour }) => {
  const child = spawn("bun", ["run", script], { cwd: name, shell: true, env: process.env })
  const prefix = `${colour}[${name}]\x1b[0m `
  const pipe = (stream, out) => {
    let rest = ""
    stream.on("data", (chunk) => {
      const lines = (rest + chunk).split(/\r?\n/)
      rest = lines.pop() ?? ""
      for (const line of lines) out.write(`${prefix}${line}\n`)
    })
  }
  pipe(child.stdout, process.stdout)
  pipe(child.stderr, process.stderr)
  child.on("exit", (code) => {
    console.log(`${prefix}stopped${code ? ` (exit code ${code})` : ""}`)
    stopAll()
  })
  return child
})

let stopping = false
function stopAll() {
  if (stopping) return
  stopping = true
  for (const child of children) if (child.exitCode === null) child.kill()
  setTimeout(() => process.exit(0), 500)
}
process.on("SIGINT", stopAll)
process.on("SIGTERM", stopAll)
