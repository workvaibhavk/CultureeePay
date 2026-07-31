import { NextResponse } from "next/server";
import { razorpay } from "@/lib/razorpay";
import { supabase } from "../../../lib/supabase";
const AMOUNT_INR = 5.68

export async function POST(req) {
  const { enrollment_no } = await req.json();

  if (!enrollment_no || typeof enrollment_no !== "string") {
    return NextResponse.json({ error: "Enrollment number required" }, { status: 400 });
  }

  const amountInPaise = Math.round(AMOUNT_INR * 100);

  const order = await razorpay.orders.create({
    amount: amountInPaise,
    currency: "INR",
    notes: { enrollment_no },
  });

//   const supabase = createClient();
  const { error } = await supabase.from("payments").insert({
    enrollment_no,
    amount: AMOUNT_INR,
    payment_status: "created",
    razorpay_order_id: order.id,
  });

  if (error) {
    return NextResponse.json({ error: "Failed to save order" }, { status: 500 });
  }

  return NextResponse.json({
    orderId: order.id,
    amount: amountInPaise,
    currency: "INR",
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
  });
}