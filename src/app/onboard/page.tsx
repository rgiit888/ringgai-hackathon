"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle, Loader2, AlertCircle, Phone } from "lucide-react";

export default function OnboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-green-50 to-white">
          <Loader2 className="size-6 animate-spin text-green-600" />
        </div>
      }
    >
      <OnboardForm />
    </Suspense>
  );
}

function OnboardForm() {
  const searchParams = useSearchParams();
  const clinicParam = searchParams.get("clinic");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState("Hindi");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!consent) {
      setError("Please provide consent to receive follow-up calls.");
      return;
    }

    const digits = phone.replace(/\D/g, "");
    if (digits.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    const fullPhone = `+91${digits}`;
    setLoading(true);

    try {
      let clinicId = clinicParam;
      if (!clinicId) {
        const clinicRes = await fetch("/api/clinics");
        if (clinicRes.ok) {
          const clinics = await clinicRes.json();
          clinicId = clinics[0]?.id;
        }
      }

      if (!clinicId) {
        setError("Unable to connect to clinic. Please try again.");
        setLoading(false);
        return;
      }

      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: fullPhone,
          language,
          clinicId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        setLoading(false);
        return;
      }

      setSuccess(true);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-green-50 to-white px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Welcome to Saathi!
          </h2>
          <p className="text-gray-600 mb-6">
            You have been registered successfully. You will receive your first
            follow-up call soon.
          </p>
          <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-left">
            <p className="text-sm text-green-800 font-medium mb-1">What happens next?</p>
            <ul className="text-sm text-green-700 space-y-1">
              <li>• Your doctor will add your prescription</li>
              <li>• Saathi will call you to check on your medicines</li>
              <li>• You can call us back anytime for help</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-green-50 to-white px-4 py-8">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
            <Phone className="h-7 w-7 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-green-700">Saathi</h1>
          <p className="mt-2 text-gray-500">
            Clinic Care Line — Patient Registration
          </p>
        </div>

        {/* Form Card */}
        <div className="rounded-2xl bg-white p-6 shadow-lg border border-gray-100">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-medium text-gray-700">
                Full Name
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11"
                autoComplete="name"
              />
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-sm font-medium text-gray-700">
                Mobile Number
              </Label>
              <div className="flex items-center gap-2">
                <span className="flex h-11 items-center rounded-md border border-input bg-gray-50 px-3 text-sm text-gray-600 font-medium">
                  +91
                </span>
                <Input
                  id="phone"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setPhone(val);
                  }}
                  className="h-11 flex-1"
                  autoComplete="tel"
                />
              </div>
              {phone.length > 0 && phone.length < 10 && (
                <p className="text-xs text-amber-600">
                  {10 - phone.length} more digit{10 - phone.length > 1 ? "s" : ""} needed
                </p>
              )}
              {phone.length === 10 && (
                <p className="text-xs text-green-600">Valid number</p>
              )}
            </div>

            {/* Language */}
            <div className="space-y-2">
              <Label htmlFor="language" className="text-sm font-medium text-gray-700">
                Preferred Language for Calls
              </Label>
              <select
                id="language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="flex h-11 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <option value="Hindi">Hindi</option>
                <option value="English">English</option>
                <option value="Kannada">Kannada</option>
                <option value="Tamil">Tamil</option>
                <option value="Telugu">Telugu</option>
                <option value="Marathi">Marathi</option>
              </select>
            </div>

            {/* Consent */}
            <div className="rounded-lg bg-gray-50 border border-gray-200 p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-5 w-5 rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                <span className="text-sm text-gray-600 leading-relaxed">
                  I agree to receive automated follow-up calls about my medication
                  from the clinic. I can opt out anytime.
                </span>
              </label>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3">
                <AlertCircle className="size-4 text-red-600 mt-0.5 shrink-0" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* Submit */}
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 text-white h-12 text-base font-medium rounded-xl shadow-md"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="size-5 animate-spin" />
                  Registering...
                </span>
              ) : (
                "Register"
              )}
            </Button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-gray-400">
          Your data is secure and used only for healthcare follow-ups.
        </p>
      </div>
    </div>
  );
}
