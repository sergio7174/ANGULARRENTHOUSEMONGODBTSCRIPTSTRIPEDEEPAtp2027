import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OwnerlisthousesComponent } from './ownerlisthouses.component';

describe('OwnerlisthousesComponent', () => {
  let component: OwnerlisthousesComponent;
  let fixture: ComponentFixture<OwnerlisthousesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OwnerlisthousesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OwnerlisthousesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
