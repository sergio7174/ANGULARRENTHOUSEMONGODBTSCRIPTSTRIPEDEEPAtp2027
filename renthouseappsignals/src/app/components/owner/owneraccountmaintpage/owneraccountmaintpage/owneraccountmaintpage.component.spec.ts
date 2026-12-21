import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OwneraccountmaintpageComponent } from './owneraccountmaintpage.component';

describe('OwneraccountmaintpageComponent', () => {
  let component: OwneraccountmaintpageComponent;
  let fixture: ComponentFixture<OwneraccountmaintpageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OwneraccountmaintpageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OwneraccountmaintpageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
