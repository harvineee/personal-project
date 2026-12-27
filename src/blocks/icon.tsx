import {
  Award, BarChart3, Bell, Calendar, Check, Clock, Code, Gift, Globe, Heart, Layers, Lock, Mail, MapPin,
  Megaphone, MessageCircle, Palette, Phone, Rocket, Search, Shield, ShoppingBag, Smile, Sparkles, Star,
  Target, Truck, Users, Wrench, Zap, type LucideIcon,
} from "lucide-react";

export const ICONS: Record<string, LucideIcon> = {
  check: Check, zap: Zap, star: Star, heart: Heart, shield: Shield, sparkles: Sparkles, rocket: Rocket,
  chart: BarChart3, globe: Globe, layers: Layers, users: Users, target: Target, mail: Mail, phone: Phone,
  message: MessageCircle, calendar: Calendar, clock: Clock, gift: Gift, award: Award, megaphone: Megaphone,
  palette: Palette, code: Code, search: Search, lock: Lock, pin: MapPin, bag: ShoppingBag, truck: Truck,
  tool: Wrench, smile: Smile, bell: Bell,
};

export function Icon({ name, className }: { name: string; className?: string }) {
  const Glyph = ICONS[name] ?? Star;
  return <Glyph className={className} strokeWidth={1.75} aria-hidden />;
}
