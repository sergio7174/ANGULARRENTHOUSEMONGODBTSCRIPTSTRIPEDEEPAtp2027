import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RecentlyAddedBookingsComponent } from './recently-added-bookings.component';

describe('RecentlyAddedBookingsComponent', () => {
  let component: RecentlyAddedBookingsComponent;
  let fixture: ComponentFixture<RecentlyAddedBookingsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecentlyAddedBookingsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RecentlyAddedBookingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
