import Link from "next/link";

export default function NotFound() {
  return <main className="grid min-h-screen place-items-center bg-slate-50 px-6"><section className="text-center"><p className="font-semibold text-blue-600">404</p><h1 className="mt-2 text-3xl font-bold">Page not found</h1><Link href="/" className="mt-6 inline-block rounded-md bg-blue-600 px-4 py-2 font-semibold text-white">Return home</Link></section></main>;
}
