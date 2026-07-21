import { ClerkProvider, Show } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { dark } from "@clerk/themes";
import { Switch, Route, Redirect, useLocation, Router as WouterRouter } from "wouter";
import { Landing } from "@/pages/Landing";
import { SignInPage } from "@/pages/SignInPage";
import { SignUpPage } from "@/pages/SignUpPage";
import { Game } from "@/pages/Game";

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

const clerkAppearance = {
  baseTheme: dark,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#c9a227",
    colorForeground: "#e8d5a0",
    colorMutedForeground: "#6b7280",
    colorDanger: "#dc2626",
    colorBackground: "#0d1528",
    colorInput: "#111827",
    colorInputForeground: "#e8d5a0",
    colorNeutral: "#374151",
    fontFamily: "Georgia, serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "w-[440px] max-w-full overflow-hidden rounded-2xl shadow-2xl",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-amber-400 font-black tracking-wide",
    headerSubtitle: "text-slate-300",
    socialButtonsBlockButtonText: "text-slate-200",
    formFieldLabel: "text-slate-200",
    footerActionLink: "text-amber-400 hover:text-amber-300",
    footerActionText: "text-slate-300",
    dividerText: "text-slate-300",
    identityPreviewEditButton: "text-amber-400",
    formFieldSuccessText: "text-green-400",
    alertText: "text-red-400",
    logoBox: "flex justify-center",
    logoImage: "w-12 h-12",
    socialButtonsBlockButton: "border-white/10 hover:border-amber-500/30 bg-white/5 hover:bg-amber-500/5",
    formButtonPrimary: "bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold tracking-wide",
    formFieldInput: "bg-slate-900/80 border-white/10 text-slate-100 placeholder-slate-600",
    footerAction: "bg-slate-900/40",
    dividerLine: "bg-white/10",
    alert: "bg-red-950/50 border-red-500/30",
    otpCodeFieldInput: "bg-slate-900 border-white/10 text-amber-400",
    formFieldRow: "",
    main: "",
  },
};

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/game" />
      </Show>
      <Show when="signed-out">
        <Landing />
      </Show>
    </>
  );
}

function GameRoute() {
  return (
    <>
      <Show when="signed-in">
        <Game />
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Welcome Back, Hero",
            subtitle: "Sign in to continue grinding IHAsolo",
          },
        },
        signUp: {
          start: {
            title: "Forge Your Legend",
            subtitle: "Create your IHAsolo account and start grinding",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <Switch>
        <Route path="/" component={HomeRedirect} />
        <Route path="/game" component={GameRoute} />
        <Route path="/sign-in/*?" component={SignInPage} />
        <Route path="/sign-up/*?" component={SignUpPage} />
        <Route>
          <Redirect to="/" />
        </Route>
      </Switch>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
