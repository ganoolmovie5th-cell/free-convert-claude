import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Halaman Tidak Ditemukan — Free Convert",
  description: "Halaman yang kamu cari tidak ada atau sudah dipindahkan.",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <PageShell title="Halaman tidak ditemukan">
      <p>Alamat yang kamu buka tidak ada atau sudah dipindahkan.</p>
      <p>
        <Link href="/">Kembali ke beranda</Link> dan pilih alat yang kamu butuhkan.
      </p>
    </PageShell>
  );
}
