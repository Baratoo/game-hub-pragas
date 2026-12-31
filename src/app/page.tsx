import { PixelBug } from "@/components/pixel-bug";

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col justify-center gap-10 px-6 py-16 sm:px-12 lg:px-24">
      <PixelBug className="h-auto w-28 text-primary sm:w-40" />
      <div className="flex flex-col gap-4">
        <h1 className="max-w-3xl text-5xl leading-none font-extrabold tracking-tight text-balance sm:text-7xl lg:text-8xl">
          Game Hub Pragas
        </h1>
        <p className="text-xl text-muted-foreground sm:text-2xl">Minha vida gamer</p>
      </div>
    </main>
  );
}
