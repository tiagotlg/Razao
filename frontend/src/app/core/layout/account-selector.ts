import { Component, computed, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Select } from 'primeng/select';

import { AccountsService } from '../../features/accounts/accounts.service';
import { ALL_ACCOUNTS, buildAccountGroups } from '../account-selection/account-options';
import { SelectedAccountService } from '../account-selection/selected-account.service';

/** Dropdown da topbar: "Todas as contas", as contas ativas e, no fim, as arquivadas. */
@Component({
  selector: 'app-account-selector',
  imports: [FormsModule, NgTemplateOutlet, Select],
  template: `
    <p-select
      [options]="groups()"
      [group]="true"
      optionGroupLabel="label"
      optionGroupChildren="items"
      optionLabel="label"
      optionValue="value"
      [ngModel]="value()"
      (ngModelChange)="onChange($event)"
      [loading]="accounts.list.isLoading()"
      ariaLabel="Conta"
      appendTo="body"
      scrollHeight="20rem"
      class="w-44 sm:w-60"
    >
      <ng-template #selectedItem let-option>
        <ng-container *ngTemplateOutlet="optionView; context: { $implicit: option }" />
      </ng-template>
      <ng-template #item let-option>
        <ng-container *ngTemplateOutlet="optionView; context: { $implicit: option }" />
      </ng-template>
    </p-select>

    <ng-template #optionView let-option>
      <div class="flex items-center gap-2 min-w-0">
        @if (option?.color) {
          <span class="size-2.5 shrink-0 rounded-full" [style.background-color]="option.color"></span>
        } @else {
          <i class="pi pi-wallet text-sm"></i>
        }
        <span class="truncate">{{ option?.label }}</span>
      </div>
    </ng-template>
  `,
})
export class AccountSelector {
  protected readonly accounts = inject(AccountsService);
  private readonly selection = inject(SelectedAccountService);

  protected readonly groups = computed(() =>
    buildAccountGroups(this.accounts.list.hasValue() ? this.accounts.list.value() : []),
  );

  /** null (Todas) vira ALL_ACCOUNTS, porque o p-select trata null como "nada escolhido". */
  protected readonly value = computed(() => this.selection.selectedId() ?? ALL_ACCOUNTS);

  protected onChange(value: string): void {
    this.selection.select(value === ALL_ACCOUNTS ? null : value);
  }
}
