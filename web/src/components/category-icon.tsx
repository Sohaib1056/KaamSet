import { AirVent, Briefcase, Camera, Car, Droplets, GraduationCap, Hammer, Laptop, Paintbrush, Scissors, Sparkles, Truck, Zap } from "lucide-react";
import type { IconName } from "@/lib/data";

const icons: Record<IconName, React.ElementType> = {
  droplets: Droplets,
  zap: Zap,
  airvent: AirVent,
  sparkles: Sparkles,
  hammer: Hammer,
  paintbrush: Paintbrush,
  car: Car,
  laptop: Laptop,
  scissors: Scissors,
  graduation: GraduationCap,
  camera: Camera,
  briefcase: Briefcase,
  truck: Truck,
};

export function CategoryIcon({ name, className }: { name: IconName; className?: string }) {
  const Icon = icons[name];
  return <Icon className={className} aria-hidden />;
}
