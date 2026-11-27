import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, timeout } from 'rxjs';
import {
  AccessCheck,
  AppSettings,
  MarketingSettings,
  MarketingStatus,
  WhatsAppGroup,
  PublicRaffle,
  Raffle,
  RaffleStats,
  Ticket,
} from './models';

const API = '/api/v1';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  // ---------- Staff ----------
  listRaffles(): Observable<Raffle[]> {
    return this.http.get<Raffle[]>(`${API}/raffles`);
  }

  getRaffle(id: string): Observable<Raffle> {
    return this.http.get<Raffle>(`${API}/raffles/${id}`);
  }

  createRaffle(body: {
    title: string;
    prize: string;
    prize_value: number;
    price_min: number;
    price_max: number;
    draw_date?: string;
    notes?: string;
    meet_url?: string;
    max_tickets_per_person?: number;
  }): Observable<Raffle> {
    return this.http.post<Raffle>(`${API}/raffles`, body);
  }

  getStats(id: string): Observable<RaffleStats> {
    return this.http.get<RaffleStats>(`${API}/raffles/${id}/stats`);
  }

  listTickets(id: string): Observable<Ticket[]> {
    return this.http.get<Ticket[]>(`${API}/raffles/${id}/tickets`);
  }

  assignTicket(
    raffleId: string,
    folio: number,
    body: { name?: string; phone?: string },
  ): Observable<Ticket> {
    return this.http.post<Ticket>(
      `${API}/raffles/${raffleId}/tickets/${folio}/assign`,
      body,
    );
  }

  markPaid(raffleId: string, folio: number, note?: string, expectedPhone?: string): Observable<Ticket> {
    return this.http.post<Ticket>(
      `${API}/raffles/${raffleId}/tickets/${folio}/pay`,
      { note, expected_phone: expectedPhone },
    );
  }

  unpayTicket(raffleId: string, folio: number, reason?: string): Observable<Ticket> {
    return this.http.post<Ticket>(
      `${API}/raffles/${raffleId}/tickets/${folio}/unpay`,
      { reason },
    );
  }

  releaseTicket(raffleId: string, folio: number, expectedPhone?: string): Observable<Ticket> {
    return this.http.post<Ticket>(
      `${API}/raffles/${raffleId}/tickets/${folio}/release`,
      { expected_phone: expectedPhone },
    );
  }

  reopenRaffle(id: string): Observable<Raffle> {
    return this.http.post<Raffle>(`${API}/raffles/${id}/reopen`, {});
  }

  closeRaffle(id: string): Observable<Raffle> {
    return this.http.post<Raffle>(`${API}/raffles/${id}/close`, {});
  }

  draw(id: string): Observable<{
    winner: { folio: number; amount: number; participant?: { name?: string } };
    total_paid: number;
  }> {
    return this.http.post<{
      winner: { folio: number; amount: number; participant?: { name?: string } };
      total_paid: number;
    }>(`${API}/raffles/${id}/draw`, {});
  }

  sendMassRemind(
    raffleId: string,
    baseUrl: string,
  ): Observable<{ sent: number; failed: number; skipped_no_phone: number; recipients: number }> {
    return this.http
      .post<{ sent: number; failed: number; skipped_no_phone: number; recipients: number }>(
        `${API}/raffles/${raffleId}/remind`,
        { base_url: baseUrl },
      )
      .pipe(timeout(180000));
  }

  exportParticipants(raffleId: string): Observable<Blob> {
    return this.http.get(`${API}/raffles/${raffleId}/export/participants`, {
      responseType: 'blob',
    });
  }

  uploadImage(file: File): Observable<{ url: string; public_id: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ url: string; public_id: string }>(
      `${API}/upload-image`,
      formData,
    );
  }

  updateRaffle(id: string, body: any): Observable<any> {
    return this.http.patch<any>(`${API}/raffles/${id}`, body);
  }

  getParticipants(): Observable<any> {
    return this.http.get<any>(`${API}/participants`);
  }

  deleteRaffle(id: string): Observable<{ ok: boolean; deleted_raffle: string; deleted_tickets: number }> {
    return this.http.delete<{ ok: boolean; deleted_raffle: string; deleted_tickets: number }>(
      `${API}/raffles/${id}`,
    );
  }

  exportBackup(raffleId: string): Observable<Blob> {
    return this.http.get(`${API}/raffles/${raffleId}/export/backup`, {
      responseType: 'blob',
    });
  }

  changePassword(
    current: string,
    next: string,
  ): Observable<{ ok: boolean; message: string; access_token: string; refresh_token: string }> {
    return this.http.post<any>(`${API}/change-password`, {
      current_password: current,
      new_password: next,
    });
  }

  // ---------- Ajustes globales ----------
  getSettings(): Observable<AppSettings> {
    return this.http.get<AppSettings>(`${API}/settings`);
  }

  updateSettings(body: AppSettings): Observable<AppSettings> {
    return this.http.put<AppSettings>(`${API}/settings`, body);
  }

  // ---------- Marketing y Automatización ----------
  getMarketingSettings(): Observable<MarketingSettings> {
    return this.http.get<MarketingSettings>(`${API}/marketing/settings`);
  }

  updateMarketingSettings(body: Partial<MarketingSettings>): Observable<MarketingSettings> {
    return this.http.put<MarketingSettings>(`${API}/marketing/settings`, body);
  }

  getMarketingStatus(raffleId: string): Observable<MarketingStatus> {
    return this.http.get<MarketingStatus>(`${API}/raffles/${raffleId}/marketing/status`);
  }

  remindUnpaid(raffleId: string, baseUrl: string): Observable<{ sent: number; failed: number; recipients: number }> {
    return this.http
      .post<{ sent: number; failed: number; recipients: number }>(
        `${API}/raffles/${raffleId}/marketing/remind-unpaid`,
        { base_url: baseUrl },
      )
      .pipe(timeout(180000));
  }

  invitePastParticipants(
    raffleId: string,
    baseUrl: string,
  ): Observable<{ sent: number; failed: number; recipients: number; remaining?: number }> {
    return this.http
      .post<{ sent: number; failed: number; recipients: number; remaining?: number }>(
        `${API}/raffles/${raffleId}/marketing/invite-past`,
        { base_url: baseUrl },
      )
      .pipe(timeout(180000));
  }

  sendPostDrawCampaign(
    raffleId: string,
    body: { base_url: string; bonus_amount: number; min_order: number },
  ): Observable<{ sent: number; failed: number; recipients: number }> {
    return this.http
      .post<{ sent: number; failed: number; recipients: number }>(
        `${API}/raffles/${raffleId}/marketing/post-draw`,
        body,
      )
      .pipe(timeout(180000));
  }

  publishFacebook(
    raffleId: string,
    body: {
      kind: 'launch' | 'milestone_50' | 'milestone_80' | 'winner';
      base_url: string;
      force?: boolean;
      image_base64?: string;
    },
  ): Observable<{
    ok: boolean;
    kind: string;
    post_id: string;
    comment_id?: string;
    comment_error?: string;
    message: string;
    first_comment?: string;
  }> {
    return this.http.post<{
      ok: boolean;
      kind: string;
      post_id: string;
      comment_id?: string;
      comment_error?: string;
      message: string;
      first_comment?: string;
    }>(
      `${API}/raffles/${raffleId}/marketing/facebook`,
      body,
    );
  }

  listWhatsAppGroups(): Observable<WhatsAppGroup[]> {
    return this.http.get<WhatsAppGroup[]>(`${API}/marketing/whatsapp-groups`);
  }

  publishWhatsAppGroup(
    raffleId: string,
    body: {
      kind: 'launch' | 'scarcity' | 'winner';
      base_url: string;
      image_base64?: string;
    },
  ): Observable<{ ok: boolean; kind: string; group_jid: string; message: string }> {
    return this.http.post<{ ok: boolean; kind: string; group_jid: string; message: string }>(
      `${API}/raffles/${raffleId}/marketing/whatsapp-group`,
      body,
    );
  }

  discoverInstagramAccount(): Observable<{ ig_user_id: string; username: string; name: string }> {
    return this.http.get<{ ig_user_id: string; username: string; name: string }>(
      `${API}/marketing/instagram-account`,
    );
  }

  publishInstagram(
    raffleId: string,
    body: { kind: 'launch' | 'milestone_50' | 'milestone_80' | 'winner'; image_base64?: string },
  ): Observable<{ ok: boolean; kind: string; media_id: string; caption: string }> {
    return this.http.post<{ ok: boolean; kind: string; media_id: string; caption: string }>(
      `${API}/raffles/${raffleId}/marketing/instagram`,
      body,
    );
  }

  publishTikTok(
    raffleId: string,
    body: {
      kind: 'launch' | 'scarcity' | 'winner';
      privacy_level?: 'SELF_ONLY' | 'PUBLIC_TO_EVERYONE' | 'MUTUAL_FOLLOW_FRIENDS';
      image_base64?: string;
    },
  ): Observable<{ ok: boolean; kind: string; publish_id: string; privacy_level: string }> {
    return this.http.post<{ ok: boolean; kind: string; publish_id: string; privacy_level: string }>(
      `${API}/raffles/${raffleId}/marketing/tiktok`,
      body,
    );
  }

  // ---------- Público ----------
  publicRaffle(slug: string): Observable<PublicRaffle> {
    return this.http.get<PublicRaffle>(`${API}/public/raffles/${slug}`);
  }

  getBoard(slug: string): Observable<any> {
    return this.http.get<any>(`${API}/public/raffles/${slug}/board`);
  }

  releasePublicTicket(slug: string, body: { folio: number; phone: string; code: string }): Observable<any> {
    return this.http.post<any>(`${API}/public/raffles/${slug}/release`, body);
  }

  checkMine(
    slug: string,
    phone: string,
    tickets: { folio: number; code: string }[],
  ): Observable<{ tickets: { folio: number; valid: boolean; status: string }[] }> {
    return this.http.post<any>(`${API}/public/raffles/${slug}/mine`, { phone, tickets });
  }

  reportPaid(slug: string, body: { folio: number; code: string }): Observable<any> {
    return this.http.post<any>(`${API}/public/raffles/${slug}/paid-report`, body);
  }

  claimTicket(
    slug: string,
    body: { folio: number; name: string; phone: string },
  ): Observable<any> {
    return this.http.post<any>(`${API}/public/raffles/${slug}/claim`, body);
  }

  access(body: {
    folio: number;
    code: string;
    raffle_slug: string;
  }): Observable<AccessCheck> {
    return this.http.post<AccessCheck>(`${API}/public/access`, body);
  }

  register(body: {
    folio: number;
    code: string;
    raffle_slug: string;
    name: string;
    phone: string;
  }): Observable<{ ok: boolean; amount: number | null; message: string }> {
    return this.http.post<{ ok: boolean; amount: number | null; message: string }>(
      `${API}/public/register`,
      body,
    );
  }

  scratch(body: {
    folio: number;
    code: string;
    raffle_slug: string;
  }): Observable<{ ok: boolean; amount: number; folio: number; message: string }> {
    return this.http.post<{ ok: boolean; amount: number; folio: number; message: string }>(
      `${API}/public/scratch`,
      body,
    );
  }
}
