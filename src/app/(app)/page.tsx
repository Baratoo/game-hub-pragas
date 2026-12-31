import { Preload } from "@/components/preload";
import { Home } from "@/features/home/home";

export default function HomePage() {
  return (
    <>
      <Preload paths={["/local"]} />
      <Home />
    </>
  );
}
