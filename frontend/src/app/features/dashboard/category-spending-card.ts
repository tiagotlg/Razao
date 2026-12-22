import { CurrencyPipe, DecimalPipe, LowerCasePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import type { ChartOptions } from 'chart.js';
import { ChartModule } from 'primeng/chart';
import { Skeleton } from 'primeng/skeleton';

import { HideValuesService } from '../../core/privacy/hide-values.service';
import { ThemeService } from '../../core/theme/theme.service';
import { categoryIconClass } from '../../shared/category-icons';
import { AnimatedCurrency } from '../../shared/ui/animated-currency';
import { delayedTrue } from '../../shared/ui/delayed';
import { EmptyState } from '../../shared/ui/empty-state';
import { buildCategoryChartData, toSlices } from './category-chart';
import { CategorySpending } from './dashboard.models';

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const PERCENT = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

/** Fundo da página, para o "respiro" de 2px entre as fatias ter a mesma cor do fundo. */
function surfaceColor(): string {
  return getComputedStyle(document.body).backgroundColor;
}

/**
 * Widget "Gastos por categoria": rosca + legenda com valor e %.
 * A legenda é HTML (não a do Chart.js) para seguir o visual e o tema do app.
 */
@Component({
  selector: 'app-category-spending-card',
  imports: [AnimatedCurrency, ChartModule, CurrencyPipe, DecimalPipe, EmptyState, LowerCasePipe, Skeleton],
  templateUrl: './category-spending-card.html',
  // Ocupa a altura toda da linha do grid (fica do tamanho do "Últimos lançamentos" ao lado)
  host: { class: 'flex' },
})
export class CategorySpendingCard {
  private readonly theme = inject(ThemeService);
  private readonly hideValues = inject(HideValuesService);

  /** null = ainda carregando. */
  readonly spending = input.required<CategorySpending[] | null>();
  /** "Dezembro de 2026", para a mensagem de mês sem gastos. */
  readonly monthTitle = input.required<string>();

  protected readonly categoryIconClass = categoryIconClass;
  protected readonly showSkeleton = delayedTrue(() => this.spending() === null);
  protected readonly slices = computed(() => toSlices(this.spending() ?? []));
  protected readonly total = computed(() => this.slices().reduce((sum, s) => sum + s.total, 0));
  protected readonly chartData = computed(() => buildCategoryChartData(this.slices()));

  protected readonly options = computed<ChartOptions>(() => {
    this.theme.isDark(); // trocou o tema → recria o gráfico com a cor de fundo nova
    const slices = this.slices();
    const hidden = this.hideValues.hidden(); // "ocultar valores": a dica do mouse esconde o R$ (a % fica)
    const doughnut = { cutout: '72%' }; // opção só da rosca: o tipo genérico do <p-chart> não a conhece
    return {
      ...doughnut,
      maintainAspectRatio: false,
      animation: { duration: 300 },
      elements: { arc: { borderWidth: 2, borderColor: surfaceColor(), hoverOffset: 4 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const slice = slices[ctx.dataIndex];
              const amount = hidden ? 'R$ ••••' : BRL.format(slice.total);
              return ` ${amount} (${PERCENT.format(slice.percentage)}%)`;
            },
          },
        },
      },
    };
  });
}
