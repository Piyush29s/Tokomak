import Image from "next/image";
import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Tokomak home">
      <Image src="/icon.svg" alt="" width={38} height={38} unoptimized />
      Tokomak
    </Link>
  );
}
