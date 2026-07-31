"use client";

import { useState, useEffect } from "react";
// import { useSearchParams } from "next/navigation";
import { loadRazorpayScript } from "@/lib/loadRazorpayScript";

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface PageProps {
  params: Promise<{ enr: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function Home({ params, searchParams }: PageProps) {
    // const searchParams = useSearchParams();
    const { enr } = await params;
    console.log(enr)
  const [enrollmentNo, setEnrollmentNo] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");

  useEffect(() => {
    const fromUrl = enr
    if (fromUrl) {
      setEnrollmentNo(fromUrl);
      console.log(fromUrl)
    }
  }, [searchParams]);

  const handlePay = async () => {
    if (!enrollmentNo.trim()) {
      alert("Please enter your enrollment number");
      return;
    }

    setLoading(true);
    setStatus("idle");

    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        alert("Failed to load payment gateway. Check your connection.");
        setLoading(false);
        return;
      }

      const res = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enrollment_no: enrollmentNo }),
      });
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Failed to create order");
        setLoading(false);
        return;
      }

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: "RJ45 Payment Collection",
        description: "Entry Fee Payment",
        order_id: data.orderId,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                enrollment_no: enrollmentNo,
              }),
            });
            const verifyData = await verifyRes.json();

            if (verifyRes.ok && verifyData.success) {
              setStatus("success");
            } else {
              setStatus("error");
            }
          } catch (err) {
            console.error(err);
            setStatus("error");
          } finally {
            // Fix 2: Reset loading state only when verification completes
            setLoading(false);
          }
        },
        modal: {
          ondismiss: function () {
            // Reset loading if user manually closes popup
            setLoading(false);
          },
        },
        theme: { color: "#16a34a" },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function () {
        setStatus("error");
        setLoading(false);
      });

      rzp.open();
      // Notice: Removed `finally { setLoading(false); }` from here so button 
      // remains disabled while Razorpay modal is open.
    } catch (err) {
      console.error(err);
      alert("Something went wrong");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">Competition Name</h1>

      <input
        type="text"
        placeholder="Enrollment Number"
        value={enrollmentNo}
        onChange={(e) => setEnrollmentNo(e.target.value)}
        className="border rounded px-4 py-2 w-64"
      />

      <button
        onClick={handlePay}
        disabled={loading}
        className="bg-green-600 text-white px-6 py-2 rounded disabled:opacity-50"
      >
        {loading ? "Processing..." : "Pay"}
      </button>

      {status === "success" && (
        <p className="text-green-600 font-semibold">✅ Payment successful!</p>
      )}
      {status === "error" && (
        <p className="text-red-600 font-semibold">❌ Payment failed. Try again.</p>
      )}
    </main>
  );
}