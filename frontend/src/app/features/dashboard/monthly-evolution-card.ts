import { Component, computed, inject, input } from '@angular/core';
import type { ChartOptions } from 'chart.js';
import { ChartModule } from 'primeng/chart';
import { Skeleton } from 'primeng/skeleton';

import { HideValuesService } from '../../core/privacy/hide-values.service';
import { ThemeService } from '../../core/theme/theme.service';
import { delayedTrue } from '../../shared/ui/delayed';
import { EmptyState } from '../../shared/ui/empty-state';
import { MonthlyEvolution } from './dashboard.models';
import { buildEvolutionChartData, EvolutionColors } from './evolution-chart';

/**
 * Cores validadas para daltonismo (deuteranopia) contra o fundo de cada tema.
 * O verde dos cards (#22c55e) ficava parecido demais com o vermelho para quem tem deuteranopia.
 */
const COLORS: Record<'dark' | 'light', EvolutionColors> = {
  dark: { income: '#10b981', expense: '#ef4444' },
  light: { income: '#059669', expense: '#ef4444' },
};

/** Grade e textos do eixo discretos: o dado é que tem que chamar a atenção. */
const AXIS: Record<'dark' | 'light', { grid: string; text: string }> = {
  dark: { grid: 'rgba(255, 255, 255, 0.08)', text: '#a1a1aa' },
  light: { grid: 'rgba(0, 0, 0, 0.08)', text: '#71717a' },
};

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
/** "R$ 5 mil" no eixo. */
const BRL_COMPACT = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact' });

/** Widget "Evolução dos últimos 12 meses": receitas × despesas por mês, em barras agrupadas. */
@Component({
  selector: 'app-monthly-evolution-card',
  imports: [ChartModule, EmptyState, Skeleton],
  templateUrl: './monthly-evolution-card.html',
})
export class MonthlyEvolutionCard {
  private readonly theme = inject(ThemeService);
  private readonly hideValues = inject(HideValuesService);

  /** null = ainda carregando. */
  readonly months = input.required<MonthlyEvolution[] | null>();

  protected readonly showSkeleton = delayedTrue(() => this.months() === null);
  protected readonly skeletonHeights = ['40%', '65%', '50%', '80%', '35%', '70%', '55%', '90%', '45%', '60%', '75%', '50%'];

  private readonly mode = computed(() => (this.theme.isDark() ? 'dark' : 'light'));
  protected readonly colors = computed(() => COLORS[this.mode()]);
  protected readonly isEmpty = computed(() => (this.months() ?? []).every((m) => m.income === 0 && m.expense === 0));
  protected readonly chartData = computed(() => buildEvolutionChartData(this.months() ?? [], this.colors()));

  protected readonly options = computed<ChartOptions>(() => {
    const axis = AXIS[this.mode()];
    const months = this.months() ?? [];
    // "Ocultar valores": as barras ficam (mostram proporção), os R$ do eixo e da dica somem
    const hidden = this.hideValues.hidden();
    const money = (value: number, format: Intl.NumberFormat) => (hidden ? 'R$ ••••' : format.format(value));
    return {
      maintainAspectRatio: false,
      animation: { duration: 300 },
      interaction: { mode: 'index', intersect: false }, // passar o mouse no mês mostra as duas barras
      // categoryPercentage 0.45: o par de barras ocupa menos da metade do espaço do mês e fica junto (com um respiro pequeno)
      datasets: { bar: { maxBarThickness: 24, borderRadius: 4, borderSkipped: 'start', categoryPercentage: 0.45, barPercentage: 0.92 } },
      scales: {
        x: { grid: { display: false }, ticks: { color: axis.text } },
        y: {
          beginAtZero: true,
          border: { display: false },
          grid: { color: axis.grid },
          ticks: { color: axis.text, maxTicksLimit: 5, callback: (value) => money(Number(value), BRL_COMPACT) },
        },
      },
      plugins: {
        legend: { display: false }, // a legenda fica no cabeçalho do card, em HTML
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${money(Number(ctx.parsed.y), BRL)}`,
            footer: (items) => {
              const result = months[items[0].dataIndex]?.result ?? 0;
              return hidden ? 'Resultado: R$ ••••' : `Resultado: ${result > 0 ? '+' : ''}${BRL.format(result)}`;
            },
          },
        },
      },
    };
  });
}
