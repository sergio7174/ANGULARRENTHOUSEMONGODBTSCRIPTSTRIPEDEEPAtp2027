import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TenantaccountmaintpageComponent } from './tenantaccountmaintpage.component';

describe('TenantaccountmaintpageComponent', () => {
  let component: TenantaccountmaintpageComponent;
  let fixture: ComponentFixture<TenantaccountmaintpageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TenantaccountmaintpageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TenantaccountmaintpageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
