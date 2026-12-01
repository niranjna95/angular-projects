import { Component, computed, inject, input, Input } from '@angular/core';
import { InvestmentListModel } from '../investment-list.model';
import { CurrencyPipe } from '@angular/common';
import { InvestmentService } from '../investment-service';

@Component({
  selector: 'app-investment-result',
  imports: [CurrencyPipe],
  templateUrl: './investment-result.html',
  styleUrl: './investment-result.css',
})
export class InvestmentResult {
  private investmentService = inject(InvestmentService);
  result = computed(() => this.investmentService.investmentResultData());
}
