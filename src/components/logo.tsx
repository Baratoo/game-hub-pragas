import Image from "next/image";

/** Emblema completo do Pragas Club. */
export function Badge({ className }: { className?: string }) {
  return (
    <Image
      src="/pragas-club.webp"
      alt="Pragas Club"
      width={492}
      height={516}
      priority
      unoptimized
      className={className}
    />
  );
}

/** Só o rato, para tamanhos pequenos. Fica ao lado do nome, por isso é decorativo. */
export function Mascot({ className }: { className?: string }) {
  return (
    <Image src="/rato.webp" alt="" width={192} height={192} unoptimized className={className} />
  );
}
