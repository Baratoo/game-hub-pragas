"use client";

import Image from "next/image";

import { useFirstImage } from "@/components/use-first-image";
import { cn } from "@/lib/utils";

import type { Member } from "./data";
import { memberName } from "./family";

/** Avatar da Steam ou a inicial do nome. Fica sempre ao lado do nome, por isso é decorativo. */
export function Avatar({ member, className }: { member: Member; className?: string }) {
  const [src, next] = useFirstImage([member.avatarUrl]);
  const style = cn("size-6 shrink-0 rounded-sm bg-secondary", className);
  return src ? (
    <Image src={src} alt="" width={64} height={64} unoptimized onError={next} className={style} />
  ) : (
    <span
      aria-hidden
      className={cn(style, "flex items-center justify-center text-xs font-semibold")}
    >
      {(member.name ?? "?").slice(0, 1).toUpperCase()}
    </span>
  );
}

/** Nomes em uma frase: "Você, Ana e Bia". */
export const ownersText = (owners: Member[]) =>
  new Intl.ListFormat("pt-BR").format(owners.map(memberName));

/** De quem é cada cópia do jogo. */
export function Owners({ owners }: { owners: Member[] }) {
  const text = ownersText(owners);
  return (
    <p className="flex min-w-0 items-center gap-2" title={text}>
      <span className="flex shrink-0 -space-x-1">
        {owners.map((owner) => (
          <Avatar key={owner.steamId} member={owner} className="size-5 ring-1 ring-background" />
        ))}
      </span>
      <span className={cn("truncate", owners.length > 1 && "sr-only")}>
        <span className="sr-only">Cópia de </span>
        {text}
      </span>
      {owners.length > 1 && <span className="shrink-0">{owners.length} cópias</span>}
    </p>
  );
}
