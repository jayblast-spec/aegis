'use client'

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center bg-canvas-soft px-4 text-ink">
      <div className="card max-w-md space-y-4 p-8 text-center">
        <h1 className="text-display-md text-ink">The embassy needs a moment.</h1>
        <button type="button" onClick={reset} className="btn btn-primary">Try again</button>
      </div>
    </main>
  )
}
