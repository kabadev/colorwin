import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div>
      <div className="">
        <Navbar />
        <div className="md:w-[100%]mt-[50px] md:mt-[70px] max-md:mb-[80px] ">
          {children}
        </div>
      </div>
    </div>
  );
}
