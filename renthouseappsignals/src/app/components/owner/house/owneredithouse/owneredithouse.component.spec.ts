import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OwneredithouseComponent } from './owneredithouse.component';

describe('OwneredithouseComponent', () => {
  let component: OwneredithouseComponent;
  let fixture: ComponentFixture<OwneredithouseComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OwneredithouseComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OwneredithouseComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
