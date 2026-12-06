import { Wrench, Zap, Snowflake, Sparkles, Stethoscope, FlaskConical, HeartPulse, Activity, BriefcaseBusiness } from 'lucide-react';

export const CATEGORY_ICONS = {
  Plumbing: Wrench, Electrician: Zap, 'AC Repair': Snowflake, 'Home Cleaning': Sparkles,
  'Doctor Visit': Stethoscope, 'Lab Tests': FlaskConical, 'Nursing Care': HeartPulse, Physiotherapy: Activity,
};
export const iconFor = (category) => CATEGORY_ICONS[category] || BriefcaseBusiness;
