/**
 * UI — Icon
 *
 * A unified icon component that wraps lucide-react-native.
 * Provides a single entry point for all icons with theme-aware sizing
 * and color fallbacks.
 */

import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '@/constants/colors';
import { useTheme } from '@/hooks/use-theme';
import type { ColorValue } from 'react-native';

// ─── Re-export all lucide icons ────────────────────────────────
export * from 'lucide-react-native';

import {
  AlertCircle,
  AlertTriangle,
  Award,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Coins,
  Copy,
  CreditCard,
  Crown,
  Dribbble,
  Droplet,
  Edit,
  ExternalLink,
  Eye,
  EyeOff,
  Filter,
  Flag,
  Gift,
  Globe,
  Hash,
  Heart,
  HelpCircle,
  Home,
  Info,
  Joystick,
  LayoutDashboard,
  Loader,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Medal,
  Menu,
  MessageCircle,
  Minus,
  MousePointerClick,
  Package,
  Percent,
  PersonStanding,
  Phone,
  PieChart,
  Play,
  Plug,
  Plus,
  Pocket,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Star,
  Target,
  ThumbsUp,
  Timer,
  TrendingUp,
  Trophy,
  Trash2,
  Upload,
  User,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react-native';

// ─── Icon registry ─────────────────────────────────────────────

export const iconSet = {
  AlertCircle,
  AlertTriangle,
  Award,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Coins,
  Copy,
  CreditCard,
  Crown,
  Dribbble,
  Droplet,
  Edit,
  ExternalLink,
  Eye,
  EyeOff,
  Filter,
  Flag,
  Gift,
  Globe,
  Hash,
  Heart,
  HelpCircle,
  Home,
  Info,
  Joystick,
  LayoutDashboard,
  Loader,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Medal,
  Menu,
  MessageCircle,
  Minus,
  MousePointerClick,
  Package,
  Percent,
  PersonStanding,
  Phone,
  PieChart,
  Play,
  Plug,
  Plus,
  Pocket,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Star,
  Target,
  ThumbsUp,
  Timer,
  TrendingUp,
  Trophy,
  Trash2,
  Upload,
  User,
  UserCheck,
  Users,
  Wallet,
  X,
};

export type IconName = keyof typeof iconSet;

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: ViewStyle;
  centered?: boolean;
}

const iconStyles = StyleSheet.create({
  centered: {
    alignSelf: 'center',
  },
});

export const Icon: React.FC<IconProps> = ({
  name,
  size = 20,
  color,
  strokeWidth = 1.5,
  style,
  centered = false,
}) => {
  const theme = useTheme();
  const IconComponent = iconSet[name];

  if (!IconComponent) {
    return null;
  }

  return (
    <IconComponent
      width={size}
      height={size}
      strokeWidth={strokeWidth}
      color={color ?? theme.text}
      style={[centered && iconStyles.centered, style]}
    />
  );
};

export default Icon;
