import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TenantaccountpageComponent } from './tenantaccountpage.component';

describe('TenantaccountpageComponent', () => {
  let component: TenantaccountpageComponent;
  let fixture: ComponentFixture<TenantaccountpageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TenantaccountpageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TenantaccountpageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
