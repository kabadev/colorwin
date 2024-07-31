import Image from "next/image";
import React from "react";
import { Button } from "./ui/button";

const Hero = () => {
  return (
    // <div className=" w-full h-[600px] ddbg-gradient-to-t from-[#f38a8a] via-[#fff2f2] to-white flex flex-col items-center justify-between p-10 px-24   ">
    //   <div className=" h-full flex justify-center items-start gap-4 flex-col">
    //     <h3 className="bg-gradient-to-r from-primary to-black text-7xl  bg-clip-text text-transparent font-black leading-[1.2]">
    //       Create Ecommerce Website for your WhatsApp
    //     </h3>
    //     <Button>GetStarted for Free</Button>
    //   </div>
    //   <div className="w-1/2 h-full absolute">
    //     <Image src="/heroimag.png" alt="Hero Image" width={1000} height={500} />
    //   </div>
    // </div>
    <div className=" -mt-[70px] flex items-center gap-4 justify-center flex-col p-32 bg-accents bg-[url('/bg-image1.png')] bg-no-repeat bg-cover  ">
      <div>
        <h3 className="bg-gradient-to-r from-primary text-center  to-[#38021b] text-6xl  bg-clip-text text-transparent font-black  leading-[1.2]">
          Create Ecommerce
        </h3>
        <h3 className="bg-gradient-to-r from-primary text-center  to-[#38021b] text-6xl  bg-clip-text text-transparent font-black  leading-[1.2]">
          for <span className="text-green-500">WhatsApp</span>
        </h3>
      </div>
      <div className="text-slate-700 text-lg w-[50%] ">
        <p className=" text-center">Simplify WhatsApp ordering.</p>
        <p className=" text-center">
          Boost sales with better customer service. List your products for free
          and reach a broad audience of potential buyers across Sierra Leone.
        </p>
      </div>
      <Button className="mt-5">Get started for free</Button>
    </div>
  );
};

export default Hero;
