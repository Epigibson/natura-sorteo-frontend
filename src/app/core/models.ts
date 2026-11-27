/** Modelos compartidos del frontend. */
export interface User {
  sub: string;
  role: string;
  name: string;
}

export interface TokenOut {
  access_token: string;
  refresh_token: string;
  token_type: string;
  role: string;
  name: string;
}

export interface Raffle {
  id: string;
  slug: string;
  title: string;
  prize: string;
  prize_value: number;
  price_min: number;
  price_max: number;
  ticket_count: number;
  status: 'draft' | 'open' | 'closed' | 'drawing' | 'drawn';
  draw_date?: string | null;
  image_url?: string | null;
  notes?: string | null;
  created_at: string;
  drawn_at?: string | null;
  winner?: {
    folio: number;
    amount: number;
    participant?: { name?: string; phone?: string };
  } | null;
}

export interface RaffleStats {
  raffle_id: string;
  total_tickets: number;
  free: number;
  delivered: number;
  registered: number;
  scratched: number;
  paid: number;
  released: number;
  revenue_expected: number;
  revenue_confirmed: number;
  participants: number;
}

export interface Ticket {
  id: string;
  raffle_id: string;
  folio: number;
  amount: number;
  status: 'free' | 'delivered' | 'registered' | 'scratched' | 'paid' | 'released';
  access_code: string;
  participant?: { name?: string; phone?: string } | null;
  delivered_at?: string | null;
  registered_at?: string | null;
  scratched_at?: string | null;
  paid_at?: string | null;
  payment_reported_at?: string | null;
  updated_at: string;
}

export interface PublicRaffle {
  slug: string;
  title: string;
  prize: string;
  prize_value: number;
  price_min: number;
  price_max: number;
  ticket_count: number;
  status: string;
  draw_date?: string | null;
  image_url?: string | null;
  paid_count: number;
  drawn: boolean;
  winner_folio?: number | null;
  winner_name?: string | null;
  organizer_whatsapp?: string | null;
}

export interface AccessCheck {
  ok: boolean;
  raffle_title: string;
  raffle_slug: string;
  folio: number;
  status: string;
  needs_registration: boolean;
  participant_name?: string | null;
  amount?: number | null;
  message: string;
}

export interface AppSettings {
  auto_release_enabled: boolean;
  auto_release_hours: number;
}

export interface MarketingSettings {
  auto_wa_on_pay: boolean;
  auto_wa_on_draw: boolean;
  auto_fb_on_create: boolean;
  auto_fb_milestones: boolean;
  public_base_url: string;
  fb_page_id: string;
  fb_token_configured: boolean;
  ig_user_id: string;
  tiktok_configured: boolean;
  evolution_configured: boolean;
  fb_page_access_token?: string | null;
  tiktok_access_token?: string | null;
  wa_vip_group_jid: string;
  wa_vip_group_invite_url: string;
}

export interface WhatsAppGroup {
  id: string;
  subject: string;
  size: number;
}

export interface MarketingStatus {
  past_participants_count: number;
  unpaid_with_phone_count: number;
  fb_posts: string[];
  ig_posts?: string[];
  tiktok_posts?: string[];
  wa_vip_posts?: string[];
  fb_configured: boolean;
  ig_configured?: boolean;
  tiktok_configured?: boolean;
  evolution_configured: boolean;
  wa_vip_group_configured?: boolean;
  past_invite_job?: {
    status: string;
    total: number;
    sent: number;
    failed: number;
    remaining: number;
  } | null;
}
