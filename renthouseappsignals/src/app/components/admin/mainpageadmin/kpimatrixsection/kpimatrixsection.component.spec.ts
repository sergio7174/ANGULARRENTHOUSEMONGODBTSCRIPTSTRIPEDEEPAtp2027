import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KpimatrixsectionComponent } from './kpimatrixsection.component';

describe('KpimatrixsectionComponent', () => {
  let component: KpimatrixsectionComponent;
  let fixture: ComponentFixture<KpimatrixsectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KpimatrixsectionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(KpimatrixsectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
