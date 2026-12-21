import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen w-full bg-gray-100">
      <Navbar />
      <div className="w-full pt-[60px] md:pt-[70px] pb-[88px] md:pb-[96px]">
        {children}
      </div>
      <Footer />
    </div>
  );
}
