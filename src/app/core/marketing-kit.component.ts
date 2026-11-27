import { Component, Input, OnChanges, OnInit, SimpleChanges, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from './api.service';
import { ToastService } from './toast.service';
import { ModalService } from './modal.service';
import { MarketingStatus, Raffle, RaffleStats } from './models';

type CopyTab = 'fb_page' | 'fb_group' | 'scarcity' | 'referral' | 'rescue';

@Component({
  selector: 'app-marketing-kit',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="mk-wrap">
      <div class="mk-header">
        <div>
          <h3>📣 Kit de Marketing y Automatización</h3>
          <p class="mk-sub">Copies listos, tarjeta PNG descargable y envíos automáticos por WhatsApp y Facebook.</p>
        </div>
        <button class="mk-toggle" (click)="open.set(!open())">
          {{ open() ? 'Ocultar ▲' : 'Abrir Kit ▼' }}
        </button>
      </div>

      @if (open()) {
        <div class="mk-grid">
          <!-- COLUMNA 1: COPIES + PNG -->
          <div class="mk-card">
            <h4>✍️ Copies listos (1 clic)</h4>
            <div class="mk-tabs">
              <button [class.active]="tab() === 'fb_page'" (click)="tab.set('fb_page')">Página FB</button>
              <button [class.active]="tab() === 'fb_group'" (click)="tab.set('fb_group')">Grupos FB</button>
              <button [class.active]="tab() === 'scarcity'" (click)="tab.set('scarcity')">Escasez</button>
              <button [class.active]="tab() === 'referral'" (click)="tab.set('referral')">Referido 1+1</button>
              <button [class.active]="tab() === 'rescue'" (click)="tab.set('rescue')">No ganadores</button>
            </div>
            <textarea class="mk-textarea" readonly [value]="activeCopy()"></textarea>
            <div class="mk-row-actions">
              <button class="mk-btn mk-btn-primary" (click)="copyActive()">📋 Copiar texto</button>
              <button class="mk-btn mk-btn-outline" (click)="downloadPromoPng()" [disabled]="generatingPng()">
                {{ generatingPng() ? 'Generando…' : '🖼️ Descargar Imagen PNG' }}
              </button>
            </div>
            <p class="mk-hint">
              Tip Facebook: pega el texto sin enlace y pon el link en el <strong>primer comentario</strong> para mayor alcance.
            </p>
          </div>

          <!-- COLUMNA 2: AUTOMATIZACIÓN WHATSAPP Y FACEBOOK -->
          <div class="mk-card">
            <h4>⚡ Automatizaciones en vivo</h4>

            <div class="mk-badges">
              <span class="mk-pill" [class.ok]="status()?.evolution_configured">
                WhatsApp: {{ status()?.evolution_configured ? 'Conectado' : 'Sin configurar' }}
              </span>
              <span class="mk-pill" [class.ok]="status()?.fb_configured">
                Facebook: {{ status()?.fb_configured ? 'Conectado' : 'Sin configurar' }}
              </span>
              <span class="mk-pill" [class.ok]="status()?.ig_configured">
                Instagram: {{ status()?.ig_configured ? 'Conectado' : 'Sin configurar' }}
              </span>
              <span class="mk-pill" [class.ok]="status()?.tiktok_configured">
                TikTok API: {{ status()?.tiktok_configured ? 'Conectado' : 'Modo 9:16' }}
              </span>
            </div>

            <div class="mk-auto-list">
              <div class="mk-auto-item">
                <div>
                  <strong>⏰ Recordar a apartados sin pagar</strong>
                  <small>{{ status()?.unpaid_with_phone_count ?? 0 }} persona(s) con folio pendiente</small>
                </div>
                <button
                  class="mk-btn mk-btn-wa"
                  (click)="runUnpaidRemind()"
                  [disabled]="busy() !== '' || !isAdmin || (status()?.unpaid_with_phone_count ?? 0) === 0"
                >
                  {{ busy() === 'unpaid' ? 'Enviando…' : 'Enviar' }}
                </button>
              </div>

              <div class="mk-auto-item mk-fb-row">
                <div>
                  <strong>📢 Anunciar en Grupo VIP de WhatsApp (Recomendado · 0% ban)</strong>
                  <small>
                    1 solo mensaje con imagen promo al Grupo VIP.
                    {{ status()?.wa_vip_group_configured ? ('Enviados: ' + ((status()?.wa_vip_posts?.length || 0) > 0 ? status()!.wa_vip_posts!.join(', ') : 'ninguno aún')) : 'Configura tu Grupo VIP en ⚙️ Configuración' }}
                  </small>
                </div>
                <div class="mk-fb-controls">
                  <select [(ngModel)]="waGroupKind" class="mk-select">
                    <option value="launch">Lanzamiento</option>
                    <option value="scarcity">Quedan pocos boletos</option>
                    <option value="winner" [disabled]="raffle.status !== 'drawn'">Ganador</option>
                  </select>
                  <button
                    class="mk-btn mk-btn-wa"
                    (click)="runWhatsAppGroupPublish()"
                    [disabled]="busy() !== '' || !isAdmin || !status()?.wa_vip_group_configured"
                  >
                    {{ busy() === 'wa_group' ? 'Enviando…' : 'Enviar al Grupo' }}
                  </button>
                </div>
              </div>

              <div class="mk-auto-item">
                <div>
                  <strong>🎟️ Invitar ex-participantes (1 a 1 · máx. 15/día)</strong>
                  @if (status()?.past_invite_job?.status === 'running') {
                    <small>
                      ⏳ Enviando en modo anti-ban:
                      {{ status()!.past_invite_job!.sent }} enviado(s), faltan {{ status()!.past_invite_job!.remaining }} (tandas de 5, pausas de 15 min)
                    </small>
                  } @else {
                    <small>{{ status()?.past_participants_count ?? 0 }} pendiente(s) · Prefiere el Grupo VIP para evitar bloqueos</small>
                  }
                </div>
                <button
                  class="mk-btn mk-btn-outline"
                  (click)="runInvitePast()"
                  [disabled]="busy() !== '' || !isAdmin || raffle.status === 'drawn' || status()?.past_invite_job?.status === 'running' || (status()?.past_participants_count ?? 0) === 0"
                >
                  {{ status()?.past_invite_job?.status === 'running' ? 'En curso…' : (busy() === 'past' ? 'Iniciando…' : 'Invitar (máx 15)') }}
                </button>
              </div>

              @if (raffle.status === 'drawn') {
                <div class="mk-auto-item">
                  <div>
                    <strong>🎁 Aviso ganador + Bono no ganadores</strong>
                    <small>Envía felicitación al ganador y cupón Natura a los demás</small>
                  </div>
                  <button
                    class="mk-btn mk-btn-wa"
                    (click)="runPostDraw()"
                    [disabled]="busy() !== '' || !isAdmin"
                  >
                    {{ busy() === 'post_draw' ? 'Enviando…' : 'Disparar' }}
                  </button>
                </div>
              }

              <div class="mk-auto-item mk-fb-row">
                <div>
                  <strong>📘 Publicar en Página de Facebook (100% automático)</strong>
                  <small>
                    Sube imagen promo + texto + primer comentario con enlace en 1 clic.
                    Publicados: {{ (status()?.fb_posts?.length || 0) > 0 ? status()!.fb_posts.join(', ') : 'ninguno aún' }}
                  </small>
                </div>
                <div class="mk-fb-controls">
                  <select [(ngModel)]="fbKind" class="mk-select">
                    <option value="launch">Lanzamiento</option>
                    <option value="milestone_50">Mitad (50%)</option>
                    <option value="milestone_80">Últimos boletos (80%)</option>
                    <option value="winner" [disabled]="raffle.status !== 'drawn'">Ganador</option>
                  </select>
                  <button
                    class="mk-btn mk-btn-fb"
                    (click)="runFacebookPublish()"
                    [disabled]="busy() !== '' || !isAdmin || !status()?.fb_configured"
                  >
                    {{ busy() === 'fb' ? 'Publicando…' : 'Publicar' }}
                  </button>
                </div>
              </div>

              <div class="mk-auto-item mk-fb-row">
                <div>
                  <strong>📸 Publicar en Instagram (1 clic)</strong>
                  <small>
                    Sube imagen promo 1080×1080 + caption con hashtags.
                    {{ status()?.ig_configured ? ('Publicados: ' + ((status()?.ig_posts?.length || 0) > 0 ? status()!.ig_posts!.join(', ') : 'ninguno aún')) : 'Vincula tu Instagram en ⚙️ Configuración' }}
                  </small>
                </div>
                <div class="mk-fb-controls">
                  <select [(ngModel)]="igKind" class="mk-select">
                    <option value="launch">Lanzamiento</option>
                    <option value="milestone_50">Mitad (50%)</option>
                    <option value="milestone_80">Últimos boletos (80%)</option>
                    <option value="winner" [disabled]="raffle.status !== 'drawn'">Ganador</option>
                  </select>
                  <button
                    class="mk-btn mk-btn-ig"
                    (click)="runInstagramPublish()"
                    [disabled]="busy() !== '' || !isAdmin || !status()?.ig_configured"
                  >
                    {{ busy() === 'ig' ? 'Publicando…' : 'Publicar IG' }}
                  </button>
                </div>
              </div>

              <div class="mk-auto-item mk-fb-row">
                <div>
                  <strong>🎵 TikTok / Reels (9:16 listo + API preparada)</strong>
                  <small>
                    Descarga imagen vertical 9:16 + copia hashtags en 1 clic, o publica vía API cuando tengas token.
                  </small>
                </div>
                <div class="mk-fb-controls">
                  <select [(ngModel)]="ttKind" class="mk-select">
                    <option value="launch">Lanzamiento</option>
                    <option value="scarcity">Últimos boletos</option>
                    <option value="winner" [disabled]="raffle.status !== 'drawn'">Ganador</option>
                  </select>
                  <button
                    class="mk-btn mk-btn-outline"
                    (click)="downloadVerticalPromoAndCopy()"
                    [disabled]="busy() !== ''"
                  >
                    {{ busy() === 'tt_dl' ? 'Generando…' : '📲 Promo 9:16' }}
                  </button>
                  @if (status()?.tiktok_configured) {
                    <button
                      class="mk-btn mk-btn-tt"
                      (click)="runTikTokPublish()"
                      [disabled]="busy() !== '' || !isAdmin"
                    >
                      {{ busy() === 'tt' ? 'Subiendo…' : 'Publicar API' }}
                    </button>
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    </section>
  `,
  styles: [`
    .mk-wrap {
      background: #fff;
      border: 1px solid #d1fae5;
      border-radius: 16px;
      padding: 16px 20px;
      margin: 18px 0 22px;
      box-shadow: 0 2px 10px rgba(27, 94, 32, 0.06);
    }
    .mk-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .mk-header h3 { margin: 0; font-size: 16px; color: #14532d; }
    .mk-sub { margin: 3px 0 0; font-size: 13px; color: #6b7280; }
    .mk-toggle {
      padding: 8px 14px;
      border-radius: 10px;
      border: 1px solid #bbf7d0;
      background: #f0fdf4;
      color: #166534;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
      white-space: nowrap;
    }
    .mk-grid {
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: 16px;
      margin-top: 16px;
      padding-top: 16px;
      border-top: 1px solid #e5e7eb;
    }
    @media (max-width: 820px) { .mk-grid { grid-template-columns: 1fr; } }
    .mk-card {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 14px;
    }
    .mk-card h4 { margin: 0 0 10px; font-size: 14px; color: #111827; }
    .mk-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
    .mk-tabs button {
      padding: 5px 10px;
      border-radius: 999px;
      border: 1px solid #d1d5db;
      background: #fff;
      font-size: 12px;
      font-weight: 600;
      color: #374151;
      cursor: pointer;
    }
    .mk-tabs button.active {
      background: #1b5e20;
      color: #fff;
      border-color: #1b5e20;
    }
    .mk-textarea {
      width: 100%;
      min-height: 150px;
      padding: 10px;
      border-radius: 10px;
      border: 1px solid #d1d5db;
      background: #fff;
      font-family: inherit;
      font-size: 12.5px;
      line-height: 1.45;
      color: #1f2937;
      resize: vertical;
      box-sizing: border-box;
    }
    .mk-row-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .mk-hint { margin: 8px 0 0; font-size: 11.5px; color: #6b7280; }
    .mk-badges { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
    .mk-pill {
      font-size: 11.5px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      background: #fee2e2;
      color: #991b1b;
    }
    .mk-pill.ok { background: #dcfce7; color: #166534; }
    .mk-auto-list { display: flex; flex-direction: column; gap: 10px; }
    .mk-auto-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      background: #fff;
      border: 1px solid #e5e7eb;
      border-radius: 10px;
      padding: 10px 12px;
    }
    .mk-auto-item strong { display: block; font-size: 13px; color: #111827; }
    .mk-auto-item small { display: block; font-size: 11.5px; color: #6b7280; margin-top: 2px; }
    .mk-fb-row { flex-direction: column; align-items: stretch; }
    .mk-fb-controls { display: flex; gap: 8px; margin-top: 4px; }
    .mk-select {
      flex: 1;
      padding: 7px 10px;
      border-radius: 8px;
      border: 1px solid #d1d5db;
      font-size: 13px;
      background: #fff;
    }
    .mk-btn {
      padding: 8px 12px;
      border-radius: 9px;
      border: none;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .mk-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .mk-btn-primary { background: #1b5e20; color: #fff; }
    .mk-btn-outline { background: #fff; color: #1b5e20; border: 1px solid #1b5e20; }
    .mk-btn-wa { background: #16a34a; color: #fff; }
    .mk-btn-fb { background: #1877f2; color: #fff; }
    .mk-btn-ig { background: linear-gradient(135deg, #e1306c, #833ab4); color: #fff; }
    .mk-btn-tt { background: #111827; color: #fff; }
  `],
})
export class MarketingKitComponent implements OnInit, OnChanges {
  @Input({ required: true }) raffle!: Raffle;
  @Input() stats: RaffleStats | null = null;
  @Input() isAdmin = false;

  open = signal(false);
  tab = signal<CopyTab>('fb_page');
  status = signal<MarketingStatus | null>(null);
  busy = signal<'' | 'unpaid' | 'past' | 'post_draw' | 'fb' | 'wa_group' | 'ig' | 'tt' | 'tt_dl'>('');
  generatingPng = signal(false);
  fbKind: 'launch' | 'milestone_50' | 'milestone_80' | 'winner' = 'launch';
  igKind: 'launch' | 'milestone_50' | 'milestone_80' | 'winner' = 'launch';
  ttKind: 'launch' | 'scarcity' | 'winner' = 'launch';
  waGroupKind: 'launch' | 'scarcity' | 'winner' = 'launch';

  constructor(
    private api: ApiService,
    private toast: ToastService,
    private modal: ModalService,
  ) {}

  ngOnInit(): void {
    this.loadStatus();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['raffle'] && !changes['raffle'].firstChange) {
      this.loadStatus();
    }
  }

  loadStatus(): void {
    if (!this.raffle?.id) return;
    this.api.getMarketingStatus(this.raffle.id).subscribe({
      next: (s) => this.status.set(s),
      error: () => {},
    });
  }

  private landingUrl(): string {
    return `${window.location.origin}/sorteo/${this.raffle.slug}`;
  }

  activeCopy = computed(() => {
    const r = this.raffle;
    const s = this.stats;
    const paid = s?.paid ?? 0;
    const free = s?.free ?? r.ticket_count;
    const url = this.landingUrl();
    const drawTxt = r.draw_date || 'en vivo próximamente';

    switch (this.tab()) {
      case 'fb_page':
        return (
          `🎁 ¡Llévate este ${r.prize} desde $${r.price_min} pesitos! ✨\n\n` +
          `Valor en catálogo: $${r.prize_value} MXN 🔥\n\n` +
          `🎰 Dinámica de raspadito digital (${r.title}):\n` +
          `🔹 Solo ${r.ticket_count} boletos disponibles\n` +
          `🔹 Cada boleto esconde un precio único entre $${r.price_min} y $${r.price_max} MXN\n` +
          `🔹 Pagues $${r.price_min} o $${r.price_max}, todos tienen la misma probabilidad de ganar 🍀\n` +
          `🔹 Sorteo EN VIVO: ${drawTxt}\n\n` +
          `👇 Entra al link del primer comentario, elige tu folio y raspa con tu dedo.\n` +
          `💬 Comenta "YO" si quieres que te lo mande por inbox.\n\n` +
          `[Primer comentario]: 👉 ${url}`
        );
      case 'fb_group':
        return (
          `✨ Dinámica de Raspadito Natura — ¡Desde $${r.price_min} pesitos! 🎁\n\n` +
          `Puedes llevarte este ${r.prize} valuado en $${r.prize_value} MXN por solo $${r.price_min} a $${r.price_max} (descubres tu precio raspando en tu cel 👀).\n\n` +
          `✅ Solo ${r.ticket_count} lugares (quedan ${free} disponibles)\n` +
          `✅ 100% transparente, sorteo en vivo\n\n` +
          `Comenta "INFO" o "YO" y te paso el tablero antes de que vuelen 🎟️👇`
        );
      case 'scarcity':
        return (
          `⏳ ¡Ya volaron ${paid} de ${r.ticket_count} boletos en ${r.title}! 🔥\n\n` +
          `Quedan solo ${free} lugares y todavía hay boletos desde $${r.price_min} MXN.\n` +
          `Recuerda que no importa si te sale $${r.price_min} o $${r.price_max}: en el sorteo todos valen igual 🍀\n\n` +
          `👉 Escoge tu folio aquí: ${url}`
        );
      case 'referral':
        return (
          `¡Listo! ✅ Tu lugar quedó confirmado en ${r.title} 🍀\n\n` +
          `🌿 Tip 1+1: si invitas a una amiga a apartar y pagar su boleto con este link, te regalo un 10% de descuento en tu próximo pedido Natura ✨\n\n` +
          `Compártele el tablero aquí: ${url}`
        );
      case 'rescue':
        return (
          `¡Hola! 🌿 Muchas gracias por participar en ${r.title}.\n\n` +
          `Aunque esta vez no cayó tu folio, tu boleto vale como bono de $${r.price_min} MXN de descuento en cualquier pedido de catálogo Natura desde $350 MXN esta semana 🎁✨\n\n` +
          `Dime qué producto necesitas y te mando el catálogo actual 😊`
        );
    }
  });

  copyActive(): void {
    navigator.clipboard.writeText(this.activeCopy());
    this.toast.success('Texto copiado', 'Listo para pegar en Facebook o WhatsApp');
  }

  private async _buildPromoPngDataUrl(
    kind: 'launch' | 'milestone_50' | 'milestone_80' | 'winner' = 'launch',
  ): Promise<string> {
    const r = this.raffle;
    const free = this.stats?.free ?? r.ticket_count;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas no disponible');

    // Fondo degradado Natura
    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, '#0b3b14');
    grad.addColorStop(0.55, '#1b5e20');
    grad.addColorStop(1, '#2e7d32');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    // Tarjeta blanca central
    ctx.fillStyle = '#ffffff';
    this._roundRect(ctx, 70, 70, 940, 940, 42);
    ctx.fill();

    // Badge superior según tipo de publicación
    const badgeText =
      kind === 'milestone_80'
        ? `🚨 ¡ÚLTIMOS ${free} BOLETOS!`
        : kind === 'milestone_50'
          ? '🔥 ¡MÁS DE LA MITAD VENDIDOS!'
          : kind === 'winner'
            ? '🏆 ¡TENEMOS GANADOR!'
            : '🎟️ RASPADITO DIGITAL NATURA';
    ctx.fillStyle = kind === 'milestone_80' ? '#fef2f2' : '#dcfce7';
    this._roundRect(ctx, 250, 105, 580, 56, 28);
    ctx.fill();
    ctx.fillStyle = kind === 'milestone_80' ? '#b91c1c' : '#166534';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(badgeText, 540, 143);

    // Título
    ctx.fillStyle = '#111827';
    ctx.font = '800 44px sans-serif';
    this._wrapText(ctx, r.title, 540, 220, 820, 52, 2);

    // Imagen del producto si existe (CORS-safe)
    let imgBottomY = 310;
    if (r.image_url) {
      try {
        const img = await this._loadImage(r.image_url);
        const boxSize = 360;
        const x = (1080 - boxSize) / 2;
        const y = 300;
        ctx.save();
        this._roundRect(ctx, x, y, boxSize, boxSize, 28);
        ctx.clip();
        const scale = Math.max(boxSize / img.width, boxSize / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, x + (boxSize - dw) / 2, y + (boxSize - dh) / 2, dw, dh);
        ctx.restore();
        imgBottomY = 695;
      } catch {
        imgBottomY = 340;
      }
    }

    // Premio y valor
    ctx.fillStyle = '#1b5e20';
    ctx.font = 'bold 34px sans-serif';
    this._wrapText(ctx, `🎁 ${r.prize}`, 540, imgBottomY + 20, 820, 42, 2);

    ctx.fillStyle = '#6b7280';
    ctx.font = '600 28px sans-serif';
    ctx.fillText(`Valor en catálogo: $${r.prize_value} MXN`, 540, imgBottomY + 115);

    // Caja precio + escasez
    ctx.fillStyle = '#f0fdf4';
    this._roundRect(ctx, 130, 825, 820, 120, 24);
    ctx.fill();
    ctx.strokeStyle = '#86efac';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#14532d';
    ctx.font = '800 40px sans-serif';
    if (kind === 'winner' && r.winner?.folio) {
      const wName = r.winner.participant?.name || 'Participante';
      ctx.fillText(`🎉 Folio ganador #${String(r.winner.folio).padStart(2, '0')}`, 540, 878);
      ctx.fillStyle = '#166534';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(`¡Felicidades ${wName}! 🍀✨`, 540, 922);
    } else {
      ctx.fillText(`Boletos de $${r.price_min} a $${r.price_max} MXN`, 540, 878);
      ctx.fillStyle = '#166534';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(`⏳ Quedan ${free} de ${r.ticket_count} lugares · Sorteo en vivo`, 540, 922);
    }

    // Pie
    ctx.fillStyle = '#4b5563';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('Pagues lo que te salga al raspar, todos tienen la misma probabilidad 🍀', 540, 982);

    return canvas.toDataURL('image/png');
  }

  async downloadPromoPng(): Promise<void> {
    this.generatingPng.set(true);
    try {
      const dataUrl = await this._buildPromoPngDataUrl(this.fbKind);
      const link = document.createElement('a');
      link.download = `promo-${this.raffle.slug}.png`;
      link.href = dataUrl;
      link.click();
      this.toast.success('Imagen descargada', 'Lista para subir a Facebook o Estados de WhatsApp');
    } catch {
      this.toast.error('No se pudo generar la imagen');
    } finally {
      this.generatingPng.set(false);
    }
  }

  private _loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  private _roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  private _wrapText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number,
    maxLines: number,
  ): void {
    const words = text.split(' ');
    let line = '';
    let lineCount = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line + words[i] + ' ';
      if (ctx.measureText(test).width > maxWidth && i > 0) {
        ctx.fillText(line.trim(), x, y + lineCount * lineHeight);
        line = words[i] + ' ';
        lineCount++;
        if (lineCount >= maxLines - 1) break;
      } else {
        line = test;
      }
    }
    ctx.fillText(line.trim(), x, y + lineCount * lineHeight);
  }

  async runUnpaidRemind(): Promise<void> {
    const n = this.status()?.unpaid_with_phone_count ?? 0;
    const ok = await this.modal.confirm({
      title: 'Recordar a apartados sin pagar',
      message: `Se enviará un WhatsApp de cobranza a ${n} persona(s) con folio pendiente.`,
      confirmLabel: 'Enviar',
    });
    if (!ok) return;
    this.busy.set('unpaid');
    this.api.remindUnpaid(this.raffle.id, window.location.origin).subscribe({
      next: (res) => {
        this.busy.set('');
        this.toast.success('Recordatorios enviados', `${res.sent} enviado(s), ${res.failed} fallo(s)`);
      },
      error: (err) => {
        this.busy.set('');
        this.toast.error('No se pudo enviar', err?.error?.detail || 'Error de conexión');
      },
    });
  }

  async runInvitePast(): Promise<void> {
    const n = this.status()?.past_participants_count ?? 0;
    const ok = await this.modal.confirm({
      title: 'Invitar ex-participantes en automático',
      message: `Se enviarán invitaciones por WhatsApp a ${n} persona(s) en tandas seguras de 12 con pausas de 3 min. Puedes cerrar esta pantalla y seguirá solo.`,
      confirmLabel: 'Iniciar envío automático',
    });
    if (!ok) return;
    this.busy.set('past');
    this.api.invitePastParticipants(this.raffle.id, window.location.origin).subscribe({
      next: (res) => {
        this.busy.set('');
        this.toast.success(
          'Envío automático iniciado',
          `Se enviarán ${res.recipients} invitaciones en tandas de 12 (pausas de 3 min). Ya no necesitas hacer nada más.`,
        );
        this.loadStatus();
      },
      error: (err) => {
        this.busy.set('');
        this.toast.error('No se pudo invitar', err?.error?.detail || 'Error de conexión');
      },
    });
  }

  async runPostDraw(): Promise<void> {
    const ok = await this.modal.confirm({
      title: 'Campaña post-sorteo',
      message: 'Se felicitará al ganador y se enviará bono de descuento Natura a quienes no ganaron.',
      confirmLabel: 'Enviar campaña',
    });
    if (!ok) return;
    this.busy.set('post_draw');
    this.api
      .sendPostDrawCampaign(this.raffle.id, {
        base_url: window.location.origin,
        bonus_amount: this.raffle.price_min || 30,
        min_order: 350,
      })
      .subscribe({
        next: (res) => {
          this.busy.set('');
          this.toast.success('Campaña enviada', `${res.sent} mensaje(s) enviado(s)`);
        },
        error: (err) => {
          this.busy.set('');
          this.toast.error('No se pudo enviar', err?.error?.detail || 'Error de conexión');
        },
      });
  }

  async runWhatsAppGroupPublish(): Promise<void> {
    this.busy.set('wa_group');
    const cardKind =
      this.waGroupKind === 'scarcity'
        ? 'milestone_80'
        : this.waGroupKind === 'winner'
          ? 'winner'
          : 'launch';
    let image_base64: string | undefined;
    try {
      image_base64 = await this._buildPromoPngDataUrl(cardKind);
    } catch {
      image_base64 = undefined;
    }
    this.api
      .publishWhatsAppGroup(this.raffle.id, {
        kind: this.waGroupKind,
        base_url: window.location.origin,
        image_base64,
      })
      .subscribe({
        next: () => {
          this.busy.set('');
          this.toast.success('Enviado al Grupo VIP', 'Imagen promo + mensaje publicados en 1 solo envío seguro');
          this.loadStatus();
        },
        error: (err) => {
          this.busy.set('');
          this.toast.error('Error al enviar al grupo', err?.error?.detail || 'Revisa Grupo VIP en Configuración');
        },
      });
  }

  private async _buildVerticalPromoPngDataUrl(
    kind: 'launch' | 'scarcity' | 'winner' = 'launch',
  ): Promise<string> {
    const r = this.raffle;
    const free = this.stats?.free ?? r.ticket_count;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas no disponible');

    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, '#072a0e');
    grad.addColorStop(0.5, '#1b5e20');
    grad.addColorStop(1, '#2e7d32');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    ctx.fillStyle = '#ffffff';
    this._roundRect(ctx, 70, 180, 940, 1540, 48);
    ctx.fill();

    const badge =
      kind === 'scarcity'
        ? `🚨 ¡ÚLTIMOS ${free} BOLETOS!`
        : kind === 'winner'
          ? '🏆 ¡TENEMOS GANADOR!'
          : '🎟️ RASPADITO DIGITAL NATURA';
    ctx.fillStyle = kind === 'scarcity' ? '#fef2f2' : '#dcfce7';
    this._roundRect(ctx, 210, 240, 660, 74, 37);
    ctx.fill();
    ctx.fillStyle = kind === 'scarcity' ? '#b91c1c' : '#166534';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(badge, 540, 289);

    ctx.fillStyle = '#111827';
    ctx.font = '800 54px sans-serif';
    this._wrapText(ctx, r.title, 540, 390, 820, 64, 2);

    let imgBottomY = 560;
    if (r.image_url) {
      try {
        const img = await this._loadImage(r.image_url);
        const boxSize = 560;
        const x = (1080 - boxSize) / 2;
        const y = 510;
        ctx.save();
        this._roundRect(ctx, x, y, boxSize, boxSize, 36);
        ctx.clip();
        const scale = Math.max(boxSize / img.width, boxSize / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, x + (boxSize - dw) / 2, y + (boxSize - dh) / 2, dw, dh);
        ctx.restore();
        imgBottomY = 1130;
      } catch {
        imgBottomY = 600;
      }
    }

    ctx.fillStyle = '#1b5e20';
    ctx.font = 'bold 44px sans-serif';
    this._wrapText(ctx, `🎁 ${r.prize}`, 540, imgBottomY + 20, 820, 54, 2);

    ctx.fillStyle = '#6b7280';
    ctx.font = '600 34px sans-serif';
    ctx.fillText(`Valor en catálogo: $${r.prize_value} MXN 🔥`, 540, imgBottomY + 150);

    ctx.fillStyle = '#f0fdf4';
    this._roundRect(ctx, 130, 1360, 820, 180, 30);
    ctx.fill();
    ctx.strokeStyle = '#86efac';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#14532d';
    ctx.font = '800 48px sans-serif';
    ctx.fillText(`Boletos de $${r.price_min} a $${r.price_max} MXN`, 540, 1435);
    ctx.fillStyle = '#166534';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(`⏳ Quedan ${free} de ${r.ticket_count} lugares · En vivo`, 540, 1500);

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('👇 Entra al LINK EN LA BIO para raspar tu folio', 540, 1630);

    return canvas.toDataURL('image/png');
  }

  async runInstagramPublish(): Promise<void> {
    this.busy.set('ig');
    let image_base64: string | undefined;
    try {
      image_base64 = await this._buildPromoPngDataUrl(this.igKind);
    } catch {
      image_base64 = undefined;
    }
    this.api.publishInstagram(this.raffle.id, { kind: this.igKind, image_base64 }).subscribe({
      next: () => {
        this.busy.set('');
        this.toast.success('Publicado en Instagram', 'Imagen promo + caption con hashtags ya están en tu Feed');
        this.loadStatus();
      },
      error: (err) => {
        this.busy.set('');
        this.toast.error('Error al publicar en Instagram', err?.error?.detail || 'Revisa IG User ID y permisos del token');
      },
    });
  }

  async downloadVerticalPromoAndCopy(): Promise<void> {
    this.busy.set('tt_dl');
    try {
      const dataUrl = await this._buildVerticalPromoPngDataUrl(this.ttKind);
      const link = document.createElement('a');
      link.download = `tiktok-9x16-${this.raffle.slug}.png`;
      link.href = dataUrl;
      link.click();
      const r = this.raffle;
      const copy =
        `🎁 ¡Llévate este ${r.prize} desde $${r.price_min} pesitos! ✨ ` +
        `Valor en catálogo $${r.prize_value} MXN 🔥 Solo ${r.ticket_count} boletos en raspadito digital. ` +
        `👇 Link en la bio para escoger tu folio 🍀 #RifasNatura #NaturaMexico #RaspaditoDigital #Queretaro`;
      await navigator.clipboard.writeText(copy).catch(() => {});
      this.toast.success('Promo 9:16 lista para TikTok/Reels', 'Imagen descargada y texto con hashtags copiado');
    } catch {
      this.toast.error('No se pudo generar la imagen vertical');
    } finally {
      this.busy.set('');
    }
  }

  async runTikTokPublish(): Promise<void> {
    this.busy.set('tt');
    let image_base64: string | undefined;
    try {
      image_base64 = await this._buildVerticalPromoPngDataUrl(this.ttKind);
    } catch {
      image_base64 = undefined;
    }
    this.api
      .publishTikTok(this.raffle.id, {
        kind: this.ttKind,
        privacy_level: 'SELF_ONLY',
        image_base64,
      })
      .subscribe({
        next: () => {
          this.busy.set('');
          this.toast.success('Enviado a TikTok', 'Publicado en tu cuenta vía TikTok Content Posting API');
          this.loadStatus();
        },
        error: (err) => {
          this.busy.set('');
          this.toast.error('Error al publicar en TikTok', err?.error?.detail || 'Revisa tu TikTok Access Token');
        },
      });
  }

  async runFacebookPublish(): Promise<void> {
    const already = this.status()?.fb_posts?.includes(this.fbKind);
    this.busy.set('fb');
    let image_base64: string | undefined;
    try {
      image_base64 = await this._buildPromoPngDataUrl(this.fbKind);
    } catch {
      image_base64 = undefined;
    }
    this.api
      .publishFacebook(this.raffle.id, {
        kind: this.fbKind,
        base_url: window.location.origin,
        force: Boolean(already),
        image_base64,
      })
      .subscribe({
        next: (res) => {
          this.busy.set('');
          const detail = res.comment_id
            ? 'Imagen promo + texto + primer comentario con enlace publicados automáticamente'
            : res.comment_error
              ? `Post publicado, pero falló el 1er comentario: ${res.comment_error}`
              : 'El post con imagen promo ya está en tu Página de Facebook';
          this.toast.success('Publicado en Facebook', detail);
          this.loadStatus();
        },
        error: (err) => {
          this.busy.set('');
          this.toast.error('Error al publicar', err?.error?.detail || 'Revisa Page ID y Token en Configuración');
        },
      });
  }
}
