"use client";

import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { Button, Field, inputClass } from "@/components/ui";
import { Dropdown } from "@/components/dropdown";
import { cn, showFirstError } from "@/lib/utils";
import { cardClass } from "@/components/green-hero";
import { api, ApiError } from "@/lib/api";

export function ContactForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState("General question");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Enter your name";
    if (!/^03\d{9}$/.test(phone.replace(/[\s-]/g, ""))) next.phone = "Enter a mobile number like 0300 1234567";
    if (message.trim().length < 10) next.message = "Tell us a little more";
    setErrors(next);
    if (Object.keys(next).length) return showFirstError();
    setSending(true);
    try {
      await api("/contact", { method: "POST", body: { name, phone, topic, message } });
      setSent(true);
    } catch (err) {
      const fields = err instanceof ApiError ? err.fields : {};
      setErrors(Object.keys(fields).length ? fields : { form: err instanceof ApiError ? err.message : "Could not send. Check your internet and try again." });
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className={cn(cardClass, "p-10 text-center")}>
        <CircleCheck className="mx-auto size-14 text-brand" />
        <h2 className="mt-3 text-2xl font-bold">Message Received</h2>
        <p className="mt-2 text-muted">Thanks, {name.split(" ")[0]}. Our team will call or message you soon.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={cn(cardClass, "space-y-5 p-5 md:p-8")}>
      <div>
        <h2 className="text-[22px] font-bold text-ink md:text-[26px]">Send Us a Message</h2>
        <p className="mt-1 text-[15px] text-ink/70">Fill in the form and our team will call or message you.</p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Your name" error={errors.name}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" className={inputClass} autoComplete="name" />
        </Field>
        <Field label="Mobile number" error={errors.phone}>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" placeholder="0300 1234567" className={inputClass} />
        </Field>
      </div>
      <Field label="Topic">
        <Dropdown
          value={topic}
          onChange={setTopic}
          options={["General question", "Problem with a booking", "Vendor verification", "Upgrade my plan"]}
        />
      </Field>
      <Field label="Message" error={errors.message}>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} placeholder="How can we help?" className={cn(inputClass, "h-auto py-3")} />
      </Field>
      {errors.form && <p role="alert" className="text-[14px] font-semibold text-red-700">{errors.form}</p>}
      <Button type="submit" size="lg" disabled={sending} className="w-full sm:w-auto sm:px-10">{sending ? "Sending…" : "Send Message"}</Button>
    </form>
  );
}
