import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OwnermainpageComponent } from './ownermainpage.component';

describe('OwnermainpageComponent', () => {
  let component: OwnermainpageComponent;
  let fixture: ComponentFixture<OwnermainpageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OwnermainpageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OwnermainpageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
