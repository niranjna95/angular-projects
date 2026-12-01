import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InvestmentInput } from '../investment-input.model';
import { InvestmentService } from '../investment-service';

@Component({
  selector: 'app-user-input',
  imports: [FormsModule],
  templateUrl: './user-input.html',
  styleUrl: './user-input.css',
})
export class UserInput {
  calculate = output<InvestmentInput>();

  enteredInitialInvestment = signal('0');
  enteredDuration = signal('10');
  enteredExpectedReturn = signal('5');
  enteredAnnualInvestment = signal('0');

  //private investmentService = inject(InvestmentService);
  constructor(private investmentService: InvestmentService) {}

  onSubmit() {
    this.investmentService.calculateInvestmentResult({
      initialInvestment: +this.enteredInitialInvestment(),
      duration: +this.enteredDuration(),
      annualInvestment: +this.enteredAnnualInvestment(),
      expectedReturn: +this.enteredExpectedReturn(),
    });
    this.enteredInitialInvestment.set('0');
    this.enteredDuration.set('10');
    this.enteredExpectedReturn.set('5');
    this.enteredAnnualInvestment.set('0');
  }
}
