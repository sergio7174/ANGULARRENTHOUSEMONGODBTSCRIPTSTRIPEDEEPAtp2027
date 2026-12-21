import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreatehouseComponent } from './createhouse.component';

describe('CreatehouseComponent', () => {
  let component: CreatehouseComponent;
  let fixture: ComponentFixture<CreatehouseComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreatehouseComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CreatehouseComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
