import {
  AlertTriangle,
  Backpack,
  BookOpenCheck,
  CheckCircle2,
  ClipboardList,
  Gamepad2,
  Hand,
  Handshake,
  HeartHandshake,
  Lightbulb,
  MessageCircle,
  Moon,
  ShieldCheck,
  SmilePlus,
  Sparkles,
  UserMinus,
  Users,
  Volume2,
} from 'lucide-react';
import { BehaviorKey, PositiveCategoryKey } from '../types';

export function BehaviorIcon({
  behaviorKey,
  className = 'w-5 h-5',
}: {
  behaviorKey: BehaviorKey;
  className?: string;
}) {
  switch (behaviorKey) {
    case 'side_talk':
      return <MessageCircle className={className} />;
    case 'interrupting':
      return <Hand className={className} />;
    case 'missing_tools':
      return <Backpack className={className} />;
    case 'non_participation':
      return <UserMinus className={className} />;
    case 'sleeping':
      return <Moon className={className} />;
    case 'playing':
      return <Gamepad2 className={className} />;
    case 'laughter_disruption':
      return <Volume2 className={className} />;
    case 'mockery':
      return <AlertTriangle className={className} />;
    case 'missing_homework':
      return <ClipboardList className={className} />;
  }
}

export function PositiveIcon({
  categoryKey,
  className = 'w-4 h-4',
}: {
  categoryKey: PositiveCategoryKey;
  className?: string;
}) {
  switch (categoryKey) {
    case 'excellent_answers':
      return <CheckCircle2 className={className} />;
    case 'activity_quality':
      return <Sparkles className={className} />;
    case 'homework_completion':
      return <BookOpenCheck className={className} />;
    case 'creative_thinking':
      return <Lightbulb className={className} />;
    case 'learning_initiative':
      return <Hand className={className} />;
    case 'peer_academic_help':
      return <Users className={className} />;
    case 'respect_teacher':
      return <ShieldCheck className={className} />;
    case 'respect_peers':
      return <Handshake className={className} />;
    case 'cooperation':
      return <Users className={className} />;
    case 'commitment':
      return <CheckCircle2 className={className} />;
    case 'responsibility':
      return <ClipboardList className={className} />;
    case 'helping_others':
      return <HeartHandshake className={className} />;
    case 'honesty':
      return <SmilePlus className={className} />;
  }
}
