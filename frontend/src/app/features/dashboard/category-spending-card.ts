import { CurrencyPipe, DecimalPipe, LowerCasePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import type { ChartOptions } from 'chart.js';
import { ChartModule } from 'primeng/chart';

import { ThemeService } from '../../core/theme/theme.service';
import { categoryIconClass } from '../../shared/category-icons';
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
  imports: [ChartModule, CurrencyPipe, DecimalPipe, LowerCasePipe],
  templateUrl: './category-spending-card.html',
})
export class CategorySpendingCard {
  private readonly theme = inject(ThemeService);

  /** null = ainda carregando. */
  readonly spending = input.required<CategorySpending[] | null>();
  /** "Dezembro de 2026", para a mensagem de mês sem gastos. */
  readonly monthTitle = input.required<string>();

  protected readonly categoryIconClass = categoryIconClass;
  protected readonly slices = computed(() => toSlices(this.spending() ?? []));
  protected readonly total = computed(() => this.slices().reduce((sum, s) => sum + s.total, 0));
  protected readonly chartData = computed(() => buildCategoryChartData(this.slices()));

  protected readonly options = computed<ChartOptions>(() => {
    this.theme.isDark(); // trocou o tema → recria o gráfico com a cor de fundo nova
    const slices = this.slices();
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
              return ` ${BRL.format(slice.total)} (${PERCENT.format(slice.percentage)}%)`;
            },
          },
        },
      },
    };
  });
}
