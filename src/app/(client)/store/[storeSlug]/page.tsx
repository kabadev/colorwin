import Category from "@/components/Category";
import Hero from "@/components/Hero";
import NavCategory from "@/components/NavCategory";
import Image from "next/image";

export default function Home() {
  return (
    <main className="">
      {/* <NavCategory /> */}
      <Hero />
      <div className="flex gap-4 px-24 w-full">
        <Category />
        <div className="w-[70%]"></div>
      </div>
    </main>
  );
}
