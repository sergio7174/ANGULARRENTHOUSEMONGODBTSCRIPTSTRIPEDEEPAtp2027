import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaintReqPipelineComponent } from './maint-req-pipeline.component';

describe('MaintReqPipelineComponent', () => {
  let component: MaintReqPipelineComponent;
  let fixture: ComponentFixture<MaintReqPipelineComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaintReqPipelineComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaintReqPipelineComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
