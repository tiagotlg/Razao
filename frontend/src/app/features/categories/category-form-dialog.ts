import { Component, effect, inject, input, model, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { ColorPicker } from 'primeng/colorpicker';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Select } from 'primeng/select';
import { SelectButton } from 'primeng/selectbutton';
import { Observable } from 'rxjs';

import { apiErrorMessage } from '../../shared/api-error';
import { CATEGORY_ICON_OPTIONS, categoryIconClass } from '../../shared/category-icons';
import { CATEGORY_KIND_OPTIONS, categoryKindLabel } from '../../shared/category-kind';
import {
  CATEGORY_NAME_MAX_LENGTH,
  DEFAULT_CATEGORY_COLOR,
  DEFAULT_CATEGORY_ICON,
  buildCategoryForm,
  toCategoryInput,
} from './category-form';
import { Category, CategoryKind } from './category.models';
import { CategoriesService } from './categories.service';

/**
 * Janela de criar/editar categoria. Mesmo formato da AccountFormDialog:
 * <app-category-form-dialog [(visible)]="aberta" [category]="categoriaOuNull" [defaultKind]="'Income'" />
 * category = null → criar (começa com o tipo de defaultKind); category = uma categoria → editar.
 */
@Component({
  selector: 'app-category-form-dialog',
  imports: [Button, ColorPicker, Dialog, InputText, Message, ReactiveFormsModule, Select, SelectButton],
  templateUrl: './category-form-dialog.html',
})
export class CategoryFormDialog {
  private readonly categories = inject(CategoriesService);
  private readonly messages = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);

  readonly visible = model(false);
  readonly category = input<Category | null>(null);
  /** Tipo já marcado ao criar (ex.: "Nova" na coluna Receitas → Receita). */
  readonly defaultKind = input<CategoryKind>('Expense');

  protected readonly form = buildCategoryForm(inject(NonNullableFormBuilder));
  protected readonly kindOptions = CATEGORY_KIND_OPTIONS;
  protected readonly iconOptions = CATEGORY_ICON_OPTIONS;
  protected readonly iconClass = categoryIconClass;
  protected readonly nameMaxLength = CATEGORY_NAME_MAX_LENGTH;

  protected readonly saving = signal(false);
  protected readonly apiError = signal<string | null>(null);

  constructor() {
    // Toda vez que a janela abre, o formulário recomeça: vazio (criar) ou com os dados da categoria (editar)
    effect(() => {
      if (!this.visible()) return;
      const category = this.category();
      const defaultKind = this.defaultKind();
      untracked(() => this.resetForm(category, defaultKind));
    });
  }

  protected isEditing(): boolean {
    return this.category() !== null;
  }

  /** Editando uma categoria que já tem lançamentos: o nome não pode mudar (regra do backend). */
  protected isNameLocked(): boolean {
    return this.category()?.isInUse ?? false;
  }

  protected showError(field: keyof typeof this.form.controls, error: string): boolean {
    const control = this.form.controls[field];
    return control.touched && control.hasError(error);
  }

  /** Ao abrir, o cursor já está no Nome (pula o Tipo, que quase sempre já vem certo). Desabilitado, não recebe foco. */
  protected focusName(): void {
    document.getElementById('category-name')?.focus();
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    // getRawValue: inclui os campos desabilitados ("kind" na edição, "name" se estiver travado)
    const input = toCategoryInput(this.form.getRawValue());
    const category = this.category();

    if (category) {
      this.send(this.categories.update(category.id, { name: input.name, icon: input.icon, color: input.color }), 'Categoria atualizada', input.name);
      return;
    }

    // Criar pede confirmação: depois que a categoria tiver lançamentos, o nome não muda mais.
    // Cancelar fecha só a confirmação; Confirmar cria e, dando certo, fecha as duas.
    this.confirmation.confirm({
      header: 'Criar categoria',
      message: `Criar a categoria "${input.name}" em ${categoryKindLabel(input.kind)}? Depois que ela tiver lançamentos, o nome não poderá ser alterado.`,
      icon: 'pi pi-question-circle',
      acceptLabel: 'Confirmar',
      rejectLabel: 'Cancelar',
      rejectButtonProps: { severity: 'secondary', text: true },
      accept: () => this.send(this.categories.create(input), 'Categoria criada', input.name),
    });
  }

  private send(request: Observable<unknown>, successSummary: string, name: string): void {
    this.saving.set(true);
    this.apiError.set(null);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.messages.add({ severity: 'success', summary: successSummary, detail: name });
        this.visible.set(false);
      },
      error: (error) => {
        this.saving.set(false);
        this.apiError.set(apiErrorMessage(error, 'Não foi possível salvar a categoria.'));
      },
    });
  }

  private resetForm(category: Category | null, defaultKind: CategoryKind): void {
    this.apiError.set(null);
    this.form.reset({
      name: category?.name ?? '',
      kind: category?.kind ?? defaultKind,
      icon: category?.icon ?? DEFAULT_CATEGORY_ICON,
      color: category?.color ?? DEFAULT_CATEGORY_COLOR,
    });
    // A API não deixa mudar o tipo de uma categoria existente (UpdateCategoryRequest não tem Kind)
    if (category) {
      this.form.controls.kind.disable();
    } else {
      this.form.controls.kind.enable();
    }
    // Com lançamentos, o nome também não muda (Category.Update no backend)
    if (category?.isInUse) {
      this.form.controls.name.disable();
    } else {
      this.form.controls.name.enable();
    }
  }
}
