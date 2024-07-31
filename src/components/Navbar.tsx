import Image from "next/image";
import Link from "next/link";
import React from "react";
import sidebarItems from "../data/menu";
import { FaRegUser, FaUserAlt } from "react-icons/fa";

const Navbar = () => {
  return (
    <div className="border-b flex items-center justify-between fixed top-0 w-full  backdrop-blur-sm bg-white/30  h-[50px] md:h-[70px] px-3 md:px-32">
      <Link href="/" className="flex items-center gap-1 ">
        <Image
          src="/slmalllogo2.png"
          alt="Salone Mall Logo "
          width={60}
          height={60}
        />
        <span className="text-2xl font-bold"> Salone Mall</span>
      </Link>
      <div className="flex items-center justify-center fixed md:relative !bottom-0 right-0 left-0  h-[70px]  max-md:p-0 md:p-2">
        <div className="w-[100%]  rounded-t-2xl md:rounded-2xl max-md:border h-full flex items-center justify-center gap-4 ">
          <div className="flex items-center">
            {sidebarItems.slice(0, 4).map((item, index) => (
              <div key={index}>
                <Link
                  href={item.path}
                  className="flex items-center gap-1 p-4 max-md:flex-col"
                >
                  <item.icon className="md:hidden text-xl text-slate-600" />
                  {item.name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div>
        <Link href="/" className="flex items-center justify-center">
          <FaRegUser className="text-2xl text-primary" />
          {/* <FaUserAlt /> */}
          {/* <Image 
            src="/slmalllogo2.png"
            alt="Salone Mall Logo "
            width={60}
            height={60}
          /> */}
        </Link>
      </div>
    </div>
  );
};

export default Navbar;
