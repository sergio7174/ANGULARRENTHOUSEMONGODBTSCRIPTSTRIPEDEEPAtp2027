import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TopownermenuComponent } from './topownermenu.component';

describe('TopownermenuComponent', () => {
  let component: TopownermenuComponent;
  let fixture: ComponentFixture<TopownermenuComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopownermenuComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TopownermenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
