import type { ActiveView } from '../types/dealership';

export type WalkthroughActionType = 'open-store-setup' | 'open-data-tools';

export interface WalkthroughStep {
  id: string;
  view: ActiveView;
  title: string;
  description: string;
  tip: string;
  actionLabel?: string;
  actionType?: WalkthroughActionType;
}

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: 'store-setup',
    view: 'radar',
    title: '1. Set Your Dealership & City',
    description:
      'Start by picking your city and entering your exact dealership name and your name. Everything in the app—local sales tax, doc fees, call/text scripts, and Google SEO—updates automatically.',
    tip: 'Click your store name in the top bar anytime to switch cities or edit store details.',
    actionLabel: 'Set Up My Store',
    actionType: 'open-store-setup',
  },
  {
    id: 'buyers-feed',
    view: 'radar',
    title: '2. Call or Text Matched Buyers',
    description:
      'Every shopper in your Buyers list is automatically paired with the best matching car on your lot—giving priority to cars sitting 60+ days. Tap Call or Text to launch your phone or messaging app with a pre-written pitch.',
    tip: 'Use the city dropdown or "Not Called Yet" tab each morning to work fresh leads first.',
  },
  {
    id: 'crm-pipeline',
    view: 'crm',
    title: '3. Track Follow-Ups in My Pipeline',
    description:
      'Move buyers through your sales stages from New Lead to Closed Won. Each lead includes ready-to-send Text, Call, and Email scripts, follow-up reminders, and a full activity history.',
    tip: 'Clicking Send Text or Copy & Log automatically logs the outreach and moves New Leads to Contacted.',
  },
  {
    id: 'lot-inventory',
    view: 'inventory',
    title: '4. Manage Inventory & Upload Your Lot',
    description:
      'Search your lot by VIN, model, or age, and spot 60+ day vehicles losing holding cost before managers cut prices. Click "buyers searching" under any car to jump straight to shoppers who want it.',
    tip: 'Ready to use your real lot? Click Import CSV to upload your dealership spreadsheet in seconds.',
    actionLabel: 'Open CSV Import',
    actionType: 'open-data-tools',
  },
  {
    id: 'payment-desk',
    view: 'desking',
    title: '5. Calculate Payments & Show Customers Safely',
    description:
      'Use the sliders to adjust price, down payment, trade-in, APR, and 36–72 month terms with your city sales tax already filled in. Save quotes or copy a clean summary to text a buyer.',
    tip: 'Sitting with a buyer? Click "Hide Profit (Customer View)" to hide dealer cost and profit on screen.',
  },
  {
    id: 'ai-chat',
    view: 'bdc',
    title: '6. Test the 24/7 AI Showroom Chat',
    description:
      'Try the quick buyer prompts or type a question like a shopper. The AI checks your live inventory, estimates monthly payments with local tax, and books confirmed test drives.',
    tip: 'All booked appointments show up in the right column where you can mark shoppers as Showed or Cancelled.',
  },
  {
    id: 'website-seo',
    view: 'seo',
    title: '7. Put Your Cars on Google (Website SEO)',
    description:
      'Pick any car—or your entire lot—and click Copy Code to grab ready-to-paste Schema.org Vehicle markup so Google shows your inventory, price, and dealership address in local car searches.',
    tip: 'Need a refresher later? Click "App Tour" in the bottom-left sidebar anytime to replay this walkthrough.',
  },
];

export function getNextStepIndex(currentIndex: number, totalSteps: number): number {
  if (totalSteps <= 0) return 0;
  return Math.min(totalSteps - 1, Math.max(0, currentIndex + 1));
}

export function getPrevStepIndex(currentIndex: number): number {
  return Math.max(0, currentIndex - 1);
}
