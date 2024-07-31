import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  // try {
  //   const reqBody = await request.json();
  //   if (!reqBody.sourceCode) {
  //     throw new Error("Missing 'Source code' field in the request body");
  //   }
  //   const response = NextResponse.json(
  //     {
  //       message: "New Conversation created successfully",
  //       success: true,
  //       data: saveData,
  //     },
  //     { status: 200 }
  //   );
  //   return response;
  // } catch (error: any) {
  //   return NextResponse.json({ error: error.message }, { status: 500 });
  // }

  return "lans ";
}
