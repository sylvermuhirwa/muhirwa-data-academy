"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const COUNTRIES = [
"Afghanistan", "Åland Islands", "Albania", "Algeria", "American Samoa",
  "Andorra", "Angola", "Anguilla", "Antarctica", "Antigua and Barbuda",
  "Argentina", "Armenia", "Aruba", "Australia", "Austria", "Azerbaijan",
  "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium",
  "Belize", "Benin", "Bermuda", "Bhutan", "Bolivia (Plurinational State of)",
  "Bonaire, Sint Eustatius and Saba", "Bosnia and Herzegovina", "Botswana",
  "Bouvet Island", "Brazil", "British Indian Ocean Territory",
  "Brunei Darussalam", "Bulgaria", "Burkina Faso", "Burundi", "Cabo Verde",
  "Cambodia", "Cameroon", "Canada", "Cayman Islands",
  "Central African Republic", "Chad", "Chile", "China", "Christmas Island",
  "Cocos (Keeling) Islands", "Colombia", "Comoros", "Congo",
  "Congo, Democratic Republic of the", "Cook Islands", "Costa Rica",
  "Côte d'Ivoire", "Croatia", "Cuba", "Curaçao", "Cyprus", "Czechia",
  "Denmark", "Djibouti", "Dominica", "Dominican Republic", "Ecuador", "Egypt",
  "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini",
  "Ethiopia", "Falkland Islands (Malvinas)", "Faroe Islands", "Fiji",
  "Finland", "France", "French Guiana", "French Polynesia",
  "French Southern Territories", "Gabon", "Gambia", "Georgia", "Germany",
  "Ghana", "Gibraltar", "Greece", "Greenland", "Grenada", "Guadeloupe",
  "Guam", "Guatemala", "Guernsey", "Guinea", "Guinea-Bissau", "Guyana",
  "Haiti", "Heard Island and McDonald Islands", "Holy See", "Honduras",
  "Hong Kong", "Hungary", "Iceland", "India", "Indonesia",
  "Iran (Islamic Republic of)", "Iraq", "Ireland", "Isle of Man", "Israel",
  "Italy", "Jamaica", "Japan", "Jersey", "Jordan", "Kazakhstan", "Kenya",
  "Kiribati", "Korea (Democratic People's Republic of)", "Korea, Republic of",
  "Kuwait", "Kyrgyzstan", "Lao People's Democratic Republic", "Latvia",
  "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania",
  "Luxembourg", "Macao", "Madagascar", "Malawi", "Malaysia", "Maldives",
  "Mali", "Malta", "Marshall Islands", "Martinique", "Mauritania",
  "Mauritius", "Mayotte", "Mexico", "Micronesia (Federated States of)",
  "Moldova, Republic of", "Monaco", "Mongolia", "Montenegro", "Montserrat",
  "Morocco", "Mozambique", "Myanmar", "Namibia", "Nauru", "Nepal",
  "Netherlands", "New Caledonia", "New Zealand", "Nicaragua", "Niger",
  "Nigeria", "Niue", "Norfolk Island", "North Macedonia",
  "Northern Mariana Islands", "Norway", "Oman", "Pakistan", "Palau",
  "Palestine, State of", "Panama", "Papua New Guinea", "Paraguay", "Peru",
  "Philippines", "Pitcairn", "Poland", "Portugal", "Puerto Rico", "Qatar",
  "Réunion", "Romania", "Russian Federation", "Rwanda", "Saint Barthélemy",
  "Saint Helena, Ascension and Tristan da Cunha", "Saint Kitts and Nevis",
  "Saint Lucia", "Saint Martin (French part)", "Saint Pierre and Miquelon",
  "Saint Vincent and the Grenadines", "Samoa", "San Marino",
  "Sao Tome and Principe", "Saudi Arabia", "Senegal", "Serbia", "Seychelles",
  "Sierra Leone", "Singapore", "Sint Maarten (Dutch part)", "Slovakia",
  "Slovenia", "Solomon Islands", "Somalia", "South Africa",
  "South Georgia and the South Sandwich Islands", "South Sudan", "Spain",
  "Sri Lanka", "Sudan", "Suriname", "Svalbard and Jan Mayen", "Sweden",
  "Switzerland", "Syrian Arab Republic", "Taiwan, Province of China",
  "Tajikistan", "Tanzania, United Republic of", "Thailand", "Timor-Leste",
  "Togo", "Tokelau", "Tonga", "Trinidad and Tobago", "Tunisia", "Turkey",
  "Turkmenistan", "Turks and Caicos Islands", "Tuvalu", "Uganda", "Ukraine",
  "United Arab Emirates",
  "United Kingdom of Great Britain and Northern Ireland",
  "United States of America", "United States Minor Outlying Islands",
  "Uruguay", "Uzbekistan", "Vanuatu", "Venezuela (Bolivarian Republic of)",
  "Viet Nam", "Virgin Islands (British)", "Virgin Islands (U.S.)",
  "Wallis and Futuna", "Western Sahara", "Yemen", "Zambia", "Zimbabwe",

];

function friendlyError(raw: string) {
  const m = raw.toLowerCase();
  if (m.includes("password")) {
    return "Please choose a stronger password. It needs at least 8 characters, a capital letter, a small letter, a number and a special character.";
  }
  if (m.includes("already") || m.includes("registered")) {
    return "This email may already have an account. Try logging in instead.";
  }
  if (m.includes("rate limit") || m.includes("too many")) {
    return "Too many attempts. Please wait a few minutes and try again.";
  }
  if (m.includes("fetch") || m.includes("network")) {
    return "Could not connect. Please check your internet and try again.";
  }
  if (m.includes("email")) {
    return "Please check that your email address is correct.";
  }
  return "Something went wrong. Please try again.";
}

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [birthYear, setBirthYear] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [agree, setAgree] = useState(false);
  const [message, setMessage] = useState("");
  const [info, setInfo] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [next, setNext] = useState("");

  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("next");
    if (n && n.startsWith("/") && !n.startsWith("//")) setNext(n);
  }, []);

  const rules = [
    { label: "At least 8 characters", ok: password.length >= 8 },
    { label: "A capital letter", ok: /[A-Z]/.test(password) },
    { label: "A small letter", ok: /[a-z]/.test(password) },
    { label: "A number", ok: /[0-9]/.test(password) },
    { label: "A special character, for example ! @ # $", ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const passwordOk = rules.every((r) => r.ok);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setInfo("");

    const year = parseInt(birthYear, 10);
    const thisYear = new Date().getFullYear();
    if (fullName.trim().length < 2) {
      setMessage("Please enter your full name.");
      return;
    }
    if (!passwordOk) {
      setMessage("Please complete every point in the password checklist.");
      return;
    }
    if (!year || year < 1940 || year > thisYear) {
      setMessage("Please enter a valid birth year, for example 2003.");
      return;
    }
    if (!country.trim()) {
      setMessage("Please choose or type your country.");
      return;
    }
    if (!agree) {
      setMessage("Please tick the box to continue.");
      return;
    }

    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}${next || "/my-learning"}`,
        data: {
          full_name: fullName.trim(),
          birth_year: String(year),
          country: country.trim(),
          city: city.trim(),
        },
      },
    });
    setBusy(false);

    if (error) {
      setMessage(friendlyError(error.message));
      return;
    }
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setMessage("This email may already have an account. Try logging in instead.");
      return;
    }
    if (data.session) {
      router.push(next || "/");
      return;
    }
    setSent(true);
  }

  async function resend() {
    setInfo("");
    setMessage("");
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}${next || "/my-learning"}` },
    });
    if (error) setMessage(friendlyError(error.message));
    else setInfo("Sent again. Please wait a minute before asking again.");
  }

  const input = "mt-1 w-full rounded border p-2";

  if (sent) {
    return (
      <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
        <div className="mx-auto max-w-md">
          <div className="mt-8 rounded-lg border bg-white p-6">
            <h1 className="text-2xl font-bold">Check your email</h1>
            <p className="mt-3 text-gray-600">
              We sent a confirmation link to <strong>{email.trim()}</strong>.
              Click the link to activate your account. If you do not see it,
              check your spam folder.
            </p>
            {message && <p className="mt-3 text-red-600">{message}</p>}
            {info && <p className="mt-3 text-green-700">{info}</p>}
            <button
              type="button"
              onClick={resend}
              className="mt-4 text-blue-800 underline"
            >
              Resend the email
            </button>
            <p className="mt-6">
              <Link href="/login" className="text-blue-800 underline">
                Go to log in
              </Link>
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-md">
        <Link href="/" className="text-blue-800 underline">
          ← Home
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Create your account</h1>

        <form
          onSubmit={handleSignup}
          className="mt-6 space-y-4 rounded-lg border bg-white p-6"
        >
          <div>
            <label className="block font-semibold">Full name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={input}
              maxLength={100}
              required
            />
          </div>

          <div>
            <label className="block font-semibold">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={input}
              placeholder="you@example.com"
              required
            />
          </div>

          <div>
            <label className="block font-semibold">Password</label>
            <div className="mt-1 flex gap-2">
              <input
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded border p-2"
                required
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                className="rounded border px-3 text-sm"
              >
                {show ? "Hide" : "Show"}
              </button>
            </div>
            <ul className="mt-2 space-y-1 text-sm">
              {rules.map((r) => (
                <li
                  key={r.label}
                  className={r.ok ? "text-green-700" : "text-gray-500"}
                >
                  {r.ok ? "✓" : "○"} {r.label}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <label className="block font-semibold">Birth year</label>
            <input
              type="number"
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value)}
              className={input}
              placeholder="2003"
              required
            />
          </div>

          <div>
            <label className="block font-semibold">Country</label>
            <input
              list="countries"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className={input}
              placeholder="Start typing, for example Rwanda"
              maxLength={80}
              required
            />
            <datalist id="countries">
              {COUNTRIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block font-semibold">City (optional)</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={input}
              maxLength={80}
            />
          </div>

          <label className="flex items-start gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              className="mt-1"
            />
            <span>
              I agree that my name, email, birth year, country and city are used
              to run my account and to understand who our learners are. They are
              not shared with advertisers. Read our <Link href="/privacy" className="text-blue-800 underline">Privacy page</Link>.
            </span>
          </label>

          {message && <p className="text-red-600">{message}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded bg-blue-800 px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-4 text-center text-gray-600">
          Already have an account?{" "}
          <Link href="/login" className="text-blue-800 underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}