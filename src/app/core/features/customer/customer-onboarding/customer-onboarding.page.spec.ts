import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CustomerOnboardingPage } from './customer-onboarding.page';

describe('CustomerOnboardingPage', () => {
  let component: CustomerOnboardingPage;
  let fixture: ComponentFixture<CustomerOnboardingPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(CustomerOnboardingPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
