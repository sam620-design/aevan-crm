import { NextResponse } from "next/server";

function clearSessionCookie(response: NextResponse) {
  response.cookies.set("aevan_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return response;
}

export async function POST(request: Request) {
  const accept = request.headers.get("accept") || "";
  if (accept.includes("application/json")) {
    return clearSessionCookie(
      NextResponse.json({ success: true, message: "Logged out successfully" })
    );
  }
  return clearSessionCookie(
    NextResponse.redirect(new URL("/login", request.url), { status: 303 })
  );
}

export async function GET(request: Request) {
  return clearSessionCookie(
    NextResponse.redirect(new URL("/login", request.url), { status: 303 })
  );
}
