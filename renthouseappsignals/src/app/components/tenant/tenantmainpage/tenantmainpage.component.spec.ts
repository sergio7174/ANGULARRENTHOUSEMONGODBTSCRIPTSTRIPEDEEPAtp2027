import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TenantmainpageComponent } from './tenantmainpage.component';

describe('TenantmainpageComponent', () => {
  let component: TenantmainpageComponent;
  let fixture: ComponentFixture<TenantmainpageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TenantmainpageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TenantmainpageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
