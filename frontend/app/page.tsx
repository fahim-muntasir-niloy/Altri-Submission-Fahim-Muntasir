import { SessionHome } from "@/components/auth/session-home";
import { Brand } from "@/components/layout/brand";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center px-4 py-16">
      <div className="grid w-full max-w-[440px] gap-8">
        <Brand />
        <SessionHome />
      </div>
    </main>
  );
}
