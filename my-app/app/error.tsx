"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="grid min-h-screen place-items-center bg-slate-50 px-6"><section className="max-w-md rounded-xl bg-white p-8 text-center shadow-sm"><h1 className="text-2xl font-bold">Something went wrong</h1><p className="mt-3 text-slate-600">Please try again. If the issue continues, contact the gym team.</p><button onClick={() => reset()} className="mt-6 rounded-md bg-blue-600 px-4 py-2 font-semibold text-white">Try again</button></section></main>;
}
