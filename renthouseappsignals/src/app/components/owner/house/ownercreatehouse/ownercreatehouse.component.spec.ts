import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OwnercreatehouseComponent } from './ownercreatehouse.component';

describe('OwnercreatehouseComponent', () => {
  let component: OwnercreatehouseComponent;
  let fixture: ComponentFixture<OwnercreatehouseComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OwnercreatehouseComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OwnercreatehouseComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
